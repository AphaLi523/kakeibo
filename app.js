'use strict';(() => {
const M = {}, C = {}, require = (n) => { n = n.slice(2); if (!C[n]) { const m = { exports: {} }; C[n] = m; M[n](m); } return C[n].exports; };
const Buffer = (() => { const module = {};
// importers.js が使うぶんだけの、小さい Buffer(ブラウザ用)
class Buffer extends Uint8Array {
  static from(v, enc) {
    if (typeof v !== 'string') return Object.setPrototypeOf(new Uint8Array(v), Buffer.prototype);
    let u;
    if (enc === 'base64') u = Uint8Array.from(atob(v.replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, '')), (c) => c.charCodeAt(0));
    else if (enc === 'latin1') u = Uint8Array.from(v, (c) => c.charCodeAt(0) & 255);
    else u = new TextEncoder().encode(v);
    return Object.setPrototypeOf(u, Buffer.prototype);
  }
  toString(enc) {
    if (enc !== 'latin1' && enc !== 'base64') return new TextDecoder().decode(this);
    let s = '';
    for (let i = 0; i < this.length; i += 8192) s += String.fromCharCode.apply(null, this.subarray(i, i + 8192));
    return enc === 'base64' ? btoa(s) : s;
  }
}
module.exports = { Buffer };
return module.exports.Buffer; })();
M['classify'] = (module) => {
// お店の名前から分類を決める(前の「わたしの家計簿」の分け方を引きつぎ)
// 分類は「大カテゴリ」か「大カテゴリ/小カテゴリ」の1つの文字で持つ
const TREE = [
  ['食費', '食料品 外食 朝ご飯 昼ご飯 夜ご飯 カフェ 飲み物 その他'], ['日用品', '消耗品 子育て用品 ペット用品 タバコ その他'], ['交通費', '電車 バス タクシー 飛行機 その他'],
  ['健康・医療', 'ジム・フィットネス 医療費 薬 その他'], ['現金・カード', '現金引き出し カード引き落とし 電子マネー その他'], ['音楽', '音楽制作'],
  ['趣味・娯楽', 'アウトドア スポーツ 映画・音楽・ゲーム 本 旅行 音楽制作 その他'], ['衣服・美容', '洋服 クリーニング 美容院・理髪 化粧品 アクセサリー エステ・ネイル その他'],
  ['特別な支出', '家具・家電 住宅・リフォーム ポイント運用 その他'], ['交際費', '飲み会 プレゼント 冠婚葬祭 その他'], ['水道・光熱費', '水道代 電気代 ガス代 その他'],
  ['通信費', '携帯電話 固定電話 インターネット 放送視聴料 宅配便 切手・はがき その他'], ['教養・教育', '習い事 新聞・雑誌 参考書 受験料 学費 学資保険 塾 その他'],
  ['自動車', 'ガソリン 駐車場 自動車保険 自動車税 自動車ローン 高速料金 車検・整備 車両 その他'], ['住宅', '家賃 住宅ローン返済 地震・火災保険 その他'],
  ['税・社会保障', '所得税・住民税 年金保険料 健康保険 その他'], ['保険', '生命保険 医療保険 その他'], ['投資', ''], ['その他', '投資 仕送り お小遣い 立替金 使途不明金 手数料 その他'], ['未分類', ''],
].map(([c, s]) => [c, s ? s.split(' ') : []]);
const CATEGORIES = TREE.map((x) => x[0]), subsOf = () => Object.fromEntries(TREE.map(([c, l]) => [c, [...l]]));
const EATOUT = ['食費/外食', '食費/カフェ']; // 「外食も食費の予算に入れる」を外したときに引く分
const LOCKED = ['食費', 'その他', '未分類']; // 計算で使うので、名前を変えたり消したりできない
const big = (c) => String(c ?? '').split('/')[0];
// 前の版(大カテゴリだけ)の分類を、今の分け方に直す
const RENEW = { 外食: '食費/外食', '外食・カフェ': '食費/外食', '家賃・住居': '住宅', '機材・ソフト': '音楽/音楽制作', '学び・仕事': '教養・教育', '医療・健康': '健康・医療' };
const OLD = ['食費', '日用品', '水道・光熱費', '通信費', '交通費', '衣服・美容', '趣味・娯楽', 'その他', '未分類', ...Object.keys(RENEW)];
const renew = (c) => RENEW[c] || c;
const INCOME = ['給与・報酬', 'ポイント', 'その他の収入'];

// 銀行の明細には「ト゛」「ヒ゜」のように、点が1文字ずつ離れて入っているものがある。くっつけて「ド」「ピ」にする
const DOTS = /([ぁ-んァ-ヶｦ-ﾝ])\s*([\u3099\u309A\u309B\u309C\uFF9E\uFF9F])/g;
const join = (s) => String(s ?? '').replace(DOTS, (_, c, d) => (c + (/[\u3099\u309B\uFF9E]/.test(d) ? '\u3099' : '\u309A')).normalize('NFKC'));
// PayPayの明細の「ゆうちょ銀行 *****12」。口座の番号を返す('' = 家計簿にない銀行、null = 銀行の口座ではない)
function bankOf(name) {
  const m = /^(.*銀行)\s*(\*+\s*\d*)?$/.exec(String(name ?? '').normalize('NFKC').trim()), id = m && { ゆうちょ銀行: 'yucho', 楽天銀行: 'rakuten' }[m[1].trim()];
  return id || (m && m[2] ? '' : null);
}
function norm(s) {
  return String(s ?? '').normalize('NFKC').toLowerCase().replace(/[‐‑–—−]/g, '-').replace(/\s+/g, '');
}
// カードの明細は半角カナで、「ー」が「-」、小さい「ッ」が「ツ」になる。くらべるときだけ、そろえる
const SMALL = { ァ: 'ア', ィ: 'イ', ゥ: 'ウ', ェ: 'エ', ォ: 'オ', ッ: 'ツ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ', ヮ: 'ワ' };
const fold = (s) => norm(join(s)).replace(/ー/g, '-').replace(/[ァィゥェォッャュョヮ]/g, (c) => SMALL[c]);
// 「ローソン 渋谷店」「ローソン 新宿店」を同じ店とみなすためのキー
function shopKey(name) {
  const n = join(name).normalize('NFKC').replace(/利用国[A-Z]{3}\s*$/, '').trim();
  const cut = n.replace(/[\s/・-]+[^\s/・-]*(店|支店|本店|営業所|駅前)$/u, '');
  return norm(cut.length >= 2 ? cut : n);
}
// 上から順に調べて、最初に当たったもの
const WORDS = [
  // 短い言葉に先に当たってしまうお店(イオンモバイルが「イオン」になるなど)は、上のほうで先に決める
  ['音楽/音楽制作', 'クリプトンフユ クリプトン・フューチャー クリプトンフューチャー sonicwire tunecore チューンコア distrokid landr.com bandlab ilok xferrecords slatedigital sonarworks dreamtonics synthesizerv vocaloid minimalaudio babyaudio kilohearts cableguys valhalla focusrite shure audio-technica オーディオテクニカ スタジオノア studionoah ノアスタジオ サウンドスタジオ スタジオペンタ リハーサルスタジオ 音楽スタジオ sunoinc suno.com udio.com'],
  ['趣味・娯楽/映画・音楽・ゲーム', 'linemusic applemusic amazonmusic kkbox appleサービス appleservices discord roblox tver skeb fantia タイトー movix ムービックス バルト9 チネチッタ 歌広場 peatix パスマーケット teket segaエンタ'],
  ['趣味・娯楽/本', '楽天kobo rakutenkobo'],
  ['教養・教育', 'wacom ワコム clipstudio セルシス celsys アイビスペイント ibispaint deepl 1password bitwarden grok xai'],
  ['通信費/インターネット', 'nordvpn expressvpn'],
  ['交通費/電車', '都営地下鉄 りんかい線'],
  ['交通費/その他', 'hellocycling コインロッカー'],
  ['日用品', 'minne creema suzuri iherb'],
  ['日用品/消耗品', 'chargespot チャージスポット inforich threeppy loft'],
  ['食費/食料品', 'nosh.jp ナッシュ basefood hellofresh ヨシケイ アコレ トライアル okストア ビッグ・エー フーディアム ヤマザキデイリーストア ピエールエルメ ゴディバ godiva リンツ lindt ビアードパパ ルピシア lupicia ネスプレッソ nespresso ネスレ'],
  ['食費/カフェ', 'pronto 椿屋 アフタヌーンティー 31アイスクリーム baskinrobbins'],
  ['食費/外食', 'から好し ねぎし 魚べい とんでん 華屋与兵衛 藍屋 ミライザカ 土間土間 笑笑 山内農場 庄や つぼ八 すた丼 東京チカラめし ドムドム クリスプサラダワークス キリンシティ foodpanda'],
  ['健康・医療/ジム・フィットネス', 'myprotein マイプロテイン'],
  ['衣服・美容/化粧品', 'ドクターシーラボ dhc ファンケル fancl オルビス orbis 資生堂 shiseido sk-ii'],
  ['衣服・美容/美容院・理髪', 'ホットペッパービューティー minimo 楽天ビューティ'],
  ['衣服・美容/洋服', 'セカンドストリート 2ndstreet トレジャーファクトリー トレファク'],
  ['特別な支出/家具・家電', 'じゃんぱら イオシス パソコン工房 ドスパラ tsukumo ツクモ マウスコンピューター デルテクノロジーズ dell.com lenovo サンワサプライ ankerjapan アンカージャパン ハードオフ hardoff オフハウス'],
  ['通信費/切手・はがき', 'ニツポンユウビン 日本ユウビン'],
  ['通信費/宅配便', 'ゆうパック'],
  ['自動車/自動車税', '自動車税'],
  ['自動車/自動車保険', '自動車保険 ソニー損保 イーデザイン損保 アクサダイレクト チューリッヒ保険 三井ダイレクト'],
  ['自動車/自動車ローン', '自動車ローン オートローン'],
  ['自動車/車検・整備', '車検 自動車整備 カー用品'],
  ['税・社会保障/年金保険料', '国民年金 年金機構 年金保険料'],
  ['税・社会保障/健康保険', '国民健康保険 コクホ'],
  ['税・社会保障/所得税・住民税', '所得税 住民税 国税 都税 市税 県税 税務署'],
  ['教養・教育/学資保険', '学資保険'],
  ['保険/医療保険', '医療保険 県民共済 都民共済 コープ共済'],
  ['保険/生命保険', '生命保険 日本生命 第一生命 明治安田 住友生命 アフラック メットライフ ライフネット オリックス生命 かんぽ'],
  ['住宅/住宅ローン返済', '住宅ローン'],
  ['通信費/放送視聴料', 'nhk 日本放送協会 放送受信料'],
  ['教養・教育/新聞・雑誌', '新聞 日経電子版'],
  ['教養・教育/塾', '学習塾 進学塾'],
  ['交際費/冠婚葬祭', '葬祭 葬儀 ご祝儀 香典'],
  ['交際費/プレゼント', 'ギフト プレゼント 花キューピット'],
  ['日用品/タバコ', 'タバコ たばこ 煙草'],
  ['日用品/子育て用品', '西松屋 赤ちゃん本舗 アカチャンホンポ ベビーザらス'],
  ['特別な支出/ポイント運用', 'ポイント運用'],
  ['その他/手数料', '手数料 年会費'],
  ['通信費/携帯電話', 'イオンモバイル メルカリモバイル'],
  ['健康・医療/医療費', '大学病院 大学附属病院 大学歯科'],
  ['食費/食料品', 'クイーンズ伊勢丹 成城石井 カルディ 京急ストア 京成ストア 相鉄ローゼン ジュピターコーヒー マイバスケツト 楽天西友 ドンキ生鮮'],
  ['特別な支出/家具・家電', 'ヤマダ電機 ヤマダデンキ'],
  ['日用品/消耗品', '100円ショップ'],
  ['食費/外食', 'レストラン京王'],
  ['健康・医療/ジム・フィットネス', 'スポーツクラブ フィットネス エニタイム anytimefitness チョコザップ chocozap コナミスポーツ カーブス ゴールドジム ルネサンス ティップネス'],
  ['健康・医療/薬', 'イオン薬局 クリエイト薬局 ウエルシア薬局処方'],
  ['健康・医療/医療費', 'ライフクリニック'],
  ['趣味・娯楽/本', 'bookwalker コミックシーモア ピッコマ piccoma ebookjapan メロンブックス とらのあな'],
  ['趣味・娯楽/旅行', '楽天トラベル じゃらん booking.com agoda expedia airbnb 一休.com アパホテル 東横イン ルートイン ドーミーイン ホテル 旅館 温泉'],
  ['趣味・娯楽/スポーツ', 'ダーツ ボウリング ボーリング'],
  ['趣味・娯楽/その他', 'スーパー銭湯 銭湯 usj ユニバーサル・スタジオ ユニバーサルスタジオ キッザニア ポケモンセンター サンリオ ジャンプショップ 駿河屋 スルガヤ まんだらけ らしんばん 快活club 快活クラブ 自遊空間 マンガ喫茶 漫画喫茶 ネットカフェ 競馬 宝くじ パチンコ'],
  ['趣味・娯楽/映画・音楽・ゲーム', 'イオンエンターテイメント イオンシネマ ラウンドワン roundone タイトーステーション namco ナムコ gigo dmm fanza pixiv booth.pm ファンティア fanbox twitch patreon ticketmaster livepocket zaiko sma-ticket ソニーミュージック ポニーキャニオン ビクターオンライン hmv 新星堂 山野楽器銀座cd'],
  ['交通費/タクシー', '日本交通 didi s.ride'],
  ['交通費/飛行機', 'スカイマーク ピーチアビエーション peach.aero ジェットスター jetstar 全日空 日本航空'],
  ['交通費/その他', 'レンタカー カーシェア オリックスカーシェア タイムズカー ループ(luup) luup ドコモバイクシェア ハローサイクリング'],
  ['交通費/電車', 'jr東日本 jr西日本 jr東海 えきねっと エキネツト スマートex ex予約 yahoo!乗換 ニモカ manaca sugoca toica kitaca'],
  ['通信費/インターネット', 'アマゾンウェブサービス amazonwebservices aws google*cloud googlecloud googleone google*one vercel cloudflare お名前.com ムームードメイン さくらインターネット xserver エックスサーバー'],
  ['教養・教育', 'microsoft マイクロソフト figma notion zoom.us midjourney cursor perplexity'],
  ['趣味・娯楽/映画・音楽・ゲーム', 'dlsite'],
  ['音楽/音楽制作', 'native*instruments waves.com wavesaudio fabfilter xlnaudio spitfire arturia presonus ableton avid.com antares celemony melodyne plugin-boutique pluginboutique loopmasters soundtoys softube uaudio universalaudio yamaha ヤマハミュージック ローランド roland rockoon ロックオン 宮地楽器 山野楽器 クロサワ楽器 イシバシガツキ 池部楽器 ミュージックランドkey'],
  ['住宅/地震・火災保険', '火災保険'],
  ['住宅/その他', '引越 ヒツコシ サカイ引越 アート引越 トランクルーム キュラーズ'],
  ['住宅/家賃', '保証会社 日本セーフティー 全保連 エイブル ミニミニ アパマン エポスカード家賃'],
  ['日用品/消耗品', 'スギ薬局 コスモス薬品 ウエルシア'],
  ['交通費/電車', 'モバイルsuica'],
  ['食費/外食', 'ガスト タンタンメン 担々麺'],
  ['趣味・娯楽/本', 'kindle audible'],
  ['趣味・娯楽/映画・音楽・ゲーム', 'ローソンエンタ アマゾンプライム amazonprime primevideo プライムビデオ'],
  ['住宅/家賃', '家賃 賃料 管理費 不動産 レオパレス 大東建託 ur賃貸'],
  ['水道・光熱費/水道代', '水道 スイドウ'],
  ['水道・光熱費/ガス代', '都市ガス 東京ガス トウキヨウガス 大阪ガス オオサカガス 東邦ガス ニチガス ニツポンガス ガス料金 ガスリヨウ'],
  ['水道・光熱費/電気代', '東京電力 東電 テプコ tepco 電力 電気 デンキリヨウ エネオスでんき eneosでんき でんき looop'],
  ['水道・光熱費', 'エネルギー'],
  ['通信費/インターネット', 'nuro iij nttコミュニケーションズ ntt東日本 ntt西日本 ocn biglobe ビッグローブ so-net ソネット nifty ニフティ wimax j:com jcom プロバイダ フレッツ 光回線'],
  ['通信費/切手・はがき', '郵便局 日本郵便 ニホンユウビン レターパック'],
  ['通信費/宅配便', 'ヤマト運輸 クロネコヤマト 佐川急便'],
  ['通信費/携帯電話', 'ドコモ docomo ソフトバンク softbank ワイモバイル 楽天モバイル povo uqモバイル ahamo linemo au料金 携帯 kddi auかんたん ソフトバンクm ラクテンモバイル mineo iijmio nttフアイナンス nttファイナンス 日本通信 airalo skype'],
  ['交通費/タクシー', 'タクシー go株式会社 uber*trip タクシ-'],
  ['交通費/飛行機', 'ana jal'],
  ['交通費/バス', '高速バス 都営バス 都バス 市バス 京王バス 東急バス 関東バス 西武バス 京急バス 神奈中'],
  ['自動車/高速料金', 'etc 高速道路'],
  ['自動車/ガソリン', 'eneos エネオス 出光 イデミツ apollostation コスモ石油 コスモセキユ シェル昭和 キグナス ガソリン'],
  ['自動車/駐車場', '駐車 タイムズ パーキング リパーク コインパーキング 三井のリパーク npc24h'],
  ['交通費/その他', 'フエリー フェリー 駐輪 自転車'],
  ['交通費/電車', 'suica pasmo icoca jr 鉄道 電鉄 メトロ 交通局 京王電鉄 東急電鉄 小田急電鉄 西武鉄道 東武鉄道 京急 京成 相鉄 阪急電鉄 阪神電車 近鉄 南海電鉄 モノレール ゆりかもめ つくばエクスプレス'],
  ['通信費/インターネット', 'github icloud dropbox'],
  ['教養・教育', 'adobe openai chatgpt anthropic claude.ai canva'],
  ['音楽/音楽制作', 'サウンドハウス 島村楽器 石橋楽器 楽器 plugin splice steinberg nativeinstruments izotope synthesia seemusic cubase image-line イケベ シマムラガッキ'],
  ['趣味・娯楽/本', '書店 紀伊國屋 ジュンク堂 ブックオフ bookoff 有隣堂 三省堂 丸善 マルゼン くまざわ 文教堂 未来屋 リブロ ヴィレッジヴァンガード ビレッジバンガード ブックファースト 書房 ブックス honto'],
  ['教養・教育/学費', '学費 授業 学院 大学 専門学校'],
  ['教養・教育/受験料', '受験 検定 模試'],
  ['教養・教育/塾', '予備校'],
  ['教養・教育/習い事', 'udemy coursera skillshare progate スクール 教室 セミナー'],
  ['日用品/消耗品', '文房具 文具 伊東屋'],
  ['趣味・娯楽', '世界堂 セカイドウ トウールズ 画材'],
  ['教養・教育', 'コンビニ印刷 キンコーズ kinkos ラクスル raksul 印刷 インサツ'],
  ['趣味・娯楽/アウトドア', 'キャンプ アウトドア 釣具'],
  ['趣味・娯楽/スポーツ', 'スポーツオーソリティ ゴルフ'],
  ['趣味・娯楽/その他', 'ディズニー ヨミウリランド ヨミランクラブ プールワイ 水族館 動物園 美術館 博物館 遊園地 サンリオピューロランド 花やしき 玩具 トイザらス おもちゃ ホビー 手芸 ユザワヤ オカダヤ'],
  ['趣味・娯楽/映画・音楽・ゲーム', 'netflix spotify youtube 映画 シネマ カラオケ ビッグエコー まねきねこ nintendo 任天堂 playstation steam ゲーム チケット ぴあ ローチケ イープラス アニメイト tower tsutaya disney apple.com/bill ユーネクスト u-next hulu dazn abema ニコニコ googleplay google*play itunes apple.com appstore fod wowow スカパー radiko crunchyroll lemino epicgames epic*games riotgames valve xbox バンダイ bandai コナミ スクウェア・エニックス カプコン ホヨバース hoyoverse cygames ガチャ ゲオ geo カラオケ館 カラオケノテツジン ジャンカラ コートダジュール コンサート ライブハウス 劇場 東京ドーム スタジアム ゲ-ムセンター'],
  ['健康・医療/ジム・フィットネス', 'ジム ヨガ yoga'],
  ['健康・医療/薬', '薬局 調剤 ヤッキョク'],
  ['健康・医療/その他', 'マッサージ りらくる コンタクト メガネ 眼鏡 jins ゾフ zoff'],
  ['税・社会保障/健康保険', '健康保険'],
  ['健康・医療/医療費', '病院 クリニック 医院 歯科 眼科 皮膚科 医療 病医院 内科 外科 小児科 耳鼻 整形 婦人科 産婦人科 心療 デンタル シカイイン 接骨 整骨 整体 鍼灸 健診'],
  ['衣服・美容/美容院・理髪', '美容 ヘア サロン hotpepperbeauty 理容 理髪 床屋 qbハウス qbhouse ヘアー ホットペッパービューティ'],
  ['衣服・美容/化粧品', 'コスメ cosme アットコスメ 化粧品 ロクシタン ロフトコスメ'],
  ['衣服・美容/アクセサリー', 'アクセサリー ジュエリー'],
  ['衣服・美容/エステ・ネイル', 'ネイル まつげ 脱毛'],
  ['衣服・美容/洋服', 'ユニクロ uniqlo gu ジーユー zozo しまむら zara h&m abc-mart 無印良品 シマムラ ムジルシ muji gu.com アベイル バースデイ gap ワークマン ライトオン ウィゴー wego earthmusic ローリーズファーム アダストリア ビームス beams アーバンリサーチ ユナイテッドアローズ shein temu grl グレイル 夢展望 アシックス asics nike ナイキ アディダス adidas コンバース 靴下屋 シューズ 東京靴流通 ルミネ パルコ parco 丸井 マルイシティ アトレ 伊勢丹 三越 高島屋 タカシマヤ 大丸 松坂屋 そごう 西武百貨店 アウトレット'],
  ['食費/カフェ', 'スターバックス スタバ starbucks ドトール タリーズ コメダ カフェ 珈琲 コーヒー 喫茶 サンマルク プロント ベローチェ ルノアール エクセルシオール サーティワン ミスタードーナツ クリスピー ミスド ハーゲンダッツ ゴンチャ 貢茶 ジアレイ タピオカ 上島珈琲 猿田彦 ブルーボトル 星乃 むさしの森 カフエ cafe coffee tully スイーツ クレープ パンケーキ 甘味 茶屋 パーラー'],
  ['食費/外食', 'マクドナルド モスバーガー ケンタッキー サイゼリヤ デニーズ ジョナサン 吉野家 松屋 すき家 なか卯 丸亀 はなまる 王将 日高屋 ラーメン らーめん 寿司 スシロー 焼肉 居酒屋 鳥貴族 クラスシ クラズシ ハマズシ カッパズシ 餃子 ギョウザ ヨシノヤ マツヤ スキヤ ナカウ マルカメ ヒダカヤ トリキゾク ロイヤルホスト バーミヤン ココス 富士そば フジソバ ココイチ 壱番屋 イチバンヤ フレッシュネス ロッテリア 魚民 磯丸 ウーバーイーツ デマエカン 食堂 レストラン カレー ピザ バーガー サブウェイ ubereats 出前館 うどん そば 定食 大戸屋 やよい軒 バーガーキング burgerking ウェンディーズ ファーストキッチン シェイクシャック kfc mcdonald マクドナルド 松のや マイカリー食堂 かつや 松乃家 ゆで太郎 小諸そば 天丼 てんや 天下一品 一蘭 イチラン 一風堂 幸楽苑 リンガーハット 来来亭 丸源 くら寿司 はま寿司 かっぱ寿司 すし 鮨 スシ 銀だこ たこ焼 お好み焼 とんかつ トンカツ 牛角 焼き鳥 焼鳥 串カツ 串かつ しゃぶ シャブ しゃぶ葉 温野菜 和民 白木屋 塚田農場 一軒め酒場 金の蔵 酒場 bar ダイニング dining キッチン kitchen ビストロ トラットリア イタリアン 中華 韓国料理 ステーキ いきなりステーキ ペッパーランチ ハンバーグ びっくりドンキー ビックリドンキ- ビッグボーイ 夢庵 ステーキガスト 和食さと 木曽路 カプリチョーザ 鎌倉パスタ ジョリーパスタ スパゲッティ パスタ ドミノ ピザーラ ピザハット フードコート 弁当 ほっともっと ホットモット オリジン ほっかほっか wolt menu株式会社 食事 料理 食べ放題 グリル 屋台 立ち飲み 立呑 飲食'],
  ['日用品', 'アマゾン amazon 楽天市場 ラクテンイチバ メルカリ yahoo!ショッピング ヤフーショッピング yahoo!フリマ paypayモール paypayフリマ ラクマ qoo10 aliexpress アリエクスプレス aupayマーケット'],
  ['特別な支出/家具・家電', 'ニトリ コジマ ビックカメラ ヨドバシ ヤマダデンキ ケーズデンキ エディオン ノジマ フランフラン francfranc ikea イケア 島忠 ジョーシン 上新電機 ソフマップ アップルストア applestore ヨドバシ.com'],
  ['衣服・美容/クリーニング', 'クリーニング コインランドリー ランドリー 白洋舍'],
  ['日用品/ペット用品', 'ペットショップ ペット用品'],
  ['自動車/車検・整備', 'オートバックス イエローハット'],
  ['日用品/消耗品', 'マツモトキヨシ マツキヨ ツルハ サンドラッグ ココカラファイン クリエイト ドラッグ ダイソー daiso セリア キャンドゥ カインズ コーナン ホームセンター ロフト ハンズ ドンキ ドン・キホーテ スリーコインズ 3coins モノタロウ スギヤマ薬品 ヤツクスドラツグ クスリのアオキ クスリノアオキ ゲンキー ダイコクドラッグ サツドラ セイムス カワチ薬品 トモズ くすりの福太郎 キリン堂 ウェルパーク v・drug ぱぱす パパス ドラツグ キャンドゥー ワッツ ダイソ- standardproducts ビバホーム スーパービバ コメリ ジョイフル本田 dcm ケーヨーデイツー ロイヤルホームセンター ナフコ lohaco アスクル askul 雑貨 生活雑貨 ファンシー 花屋 フラワー 青山フラワー ドン.キホーテ ディスカウント オリンピック olympic'],
  ['食費/飲み物', '自販機 自動販売機 coke*on cokeon コークオン コカコーラ 伊藤園 サントリー ダイドー'],
  ['食費/食料品', 'セブン-イレブン セブンイレブン ファミリーマート ファミマ ローソン ミニストップ デイリーヤマザキ ニューデイズ newdays イオン マックスバリュ まいばすけっと 西友 seiyu ライフ 業務スーパー オーケー サミット マルエツ イトーヨーカドー 東急ストア ヤオコー ベルク ロピア オオゼキ スーパー 成城石井 カルディ コープ 生協 ベーカリー パン屋 青果 精肉 鮮魚 コストコ イナゲヤ いなげや ハナマサ ビッグエー セイユウ ダイエー セブン-イレブン 7-eleven seveneleven lawson familymart ナチュラルローソン セイコーマート ポプラ ヤマザキショップ コンビニ aeon ザ・ビッグ マックスバリユ マイバスケツト ピーコックストア peacock ok株式会社 オ-ケ- summit 東武ストア 京王ストア 小田急oxストア 京急ストア 相鉄ローゼン いなげや コモディイイダ マミーマート エコス ベイシア ヤマナカ バロー ロヂャース ラ・ムー ラムー ドンキ生鮮 ジャパンミート ロピア lopia 紀ノ国屋 明治屋 クイーンズ伊勢丹 北野エース ジュピターコーヒー 関西スーパー 平和堂 イズミヤ ゆめタウン ハローズ マルナカ サンリブ 阪急オアシス フレスタ マルショク ハローデイ タイヨー ヨークマート ヨークベニマル ヨークフーズ ウオロク 原信 リオンドール アークス ラルズ コープさっぽろ とくし丸 オイシックス oisix らでぃっしゅ パルシステム ネットスーパー 食品 フーズ フード 食料 市場 八百屋 魚屋 肉屋 米店 酒店 酒屋 リカー やまや カクヤス ベーカリ- 木村屋 アンデルセン ポンパドウル ドンク ヴィドフランス ビ-ドフランス 製パン ケーキ 洋菓子 和菓子 菓子 シャトレーゼ 不二家 コージーコーナー おかしのまちおか'],
].map(([c, s]) => [c, s.split(' ').map((w) => {
  const n = fold(w);
  const short = /^[a-z]{1,3}$/.test(n) && new RegExp(`(^|[^a-z])${n}([^a-z]|$)`); // 短い英字は単語としてだけ当てる
  return short ? (t) => short.test(t) : (t) => t.includes(n);
})]);

function classify(name, rules) {
  const n = fold(name), k = fold(shopKey(name));
  if (!n) return '未分類';
  // 1) 直してもらったお店 2) お店の名前にある言葉、の順に予測する
  let best = null;
  for (const r of rules) {
    const m = fold(r.merchant);
    if (m === k) return r.category;
    if (m.length >= 3 && n.startsWith(m) && (!best || r.merchant.length > best.merchant.length)) best = r;
  }
  if (best) return best.category;
  for (const [c, tests] of WORDS) if (tests.some((t) => t(n))) return c;
  return '未分類';
}
module.exports = { subsOf, EATOUT, OLD, big, renew, CATEGORIES, LOCKED, INCOME, join, bankOf, norm, fold, shopKey, classify };
};
M['calendar'] = (module) => {
// 投信の約定日の予測。日付は 'YYYY-MM-DD'。
// 決まり(楽天証券と三菱UFJアセットの公式で2026-12-29に確認): 締切は15:30。申込日は、国内の休み(土日・祝日・12/31〜1/3)と、その投信の休業日をとばす。
// 海外の投信の約定日は申込日の次の国内営業日、国内の投信と純金は申込日。米国の投信の休業日は、ニューヨークの取引所と銀行の休み
const DAY = 86400000, at = (y, m, d) => Date.UTC(y, m - 1, d), iso = (t) => new Date(t).toISOString().slice(0, 10), wd = (t) => new Date(t).getUTCDay();
const nth = (y, m, week, n) => { const f = at(y, m, 1); return f + ((week - wd(f) + 7) % 7 + (n - 1) * 7) * DAY; }; // n番目の◯曜日
const lastMon = (y, m) => { const e = at(y, m + 1, 0); return e - ((wd(e) + 6) % 7) * DAY; };
const cache = new Map(), keepIn = (k, make) => cache.get(k) || cache.set(k, make()).get(k);
function japan(y) {
  return keepIn(`jp${y}`, () => {
    const eq = (base) => Math.floor(base + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4)), F = [[1, 1], [2, 11], [2, 23], [3, eq(20.8431)], [4, 29], [5, 3], [5, 4], [5, 5], [8, 11], [9, eq(23.2488)], [11, 3], [11, 23]];
    const s = new Set([...F.map(([m, d]) => at(y, m, d)), nth(y, 1, 1, 2), nth(y, 7, 1, 3), nth(y, 9, 1, 3), nth(y, 10, 1, 2)]);
    if (y === 2021) for (const [a, b] of [[nth(y, 7, 1, 3), at(y, 7, 22)], [at(y, 8, 11), at(y, 8, 8)], [nth(y, 10, 1, 2), at(y, 7, 23)]]) { s.delete(a); s.add(b); } // オリンピックの年
    for (const t of [...s]) if (!s.has(t + DAY) && s.has(t + 2 * DAY) && wd(t + DAY) !== 0) s.add(t + DAY); // 祝日にはさまれた日
    for (const t of [...s].sort((a, b) => a - b)) if (wd(t) === 0) { let n = t; while (s.has(n)) n += DAY; s.add(n); } // 振替休日
    for (const [m, d] of [[1, 2], [1, 3], [12, 31]]) s.add(at(y, m, d));
    return new Set([...s].map(iso));
  });
}
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return at(y, Math.floor(n / 31), n % 31 + 1);
}
function america(y) {
  return keepIn(`us${y}`, () => {
    const shift = (t) => (wd(t) === 6 ? t - DAY : wd(t) === 0 ? t + DAY : t), ny = at(y, 1, 1);
    return new Set([wd(ny) === 0 ? ny + DAY : ny, nth(y, 1, 1, 3), nth(y, 2, 1, 3), easter(y) - 2 * DAY, lastMon(y, 5), ...(y >= 2022 ? [shift(at(y, 6, 19))] : []), shift(at(y, 7, 4)), nth(y, 9, 1, 1), nth(y, 10, 1, 2), ...(wd(at(y, 11, 11)) === 6 ? [] : [shift(at(y, 11, 11))]), nth(y, 11, 4, 4), shift(at(y, 12, 25))].map(iso));
  });
}
const plain = (s) => String(s ?? '').normalize('NFKC');
// 国内のものだけの投信と純金は、注文した日の値段で買う(名前で見分ける)
const sameDay = (name) => /国内|日本株|日経|TOPIX|JPX|純金/i.test(plain(name)) && !/除く日本|先進国|新興国|世界|米国|バランス/.test(plain(name));
const world = (name) => /世界|オール.?カントリー/.test(plain(name)); // ロンドンの12/26の休みも入る(ほかの国の休みは入れていない)
const boxing = (y) => { const w = wd(at(y, 12, 26)); return iso(at(y, 12, w === 6 || w === 0 ? 28 : w === 1 ? 27 : 26)); };
const open = (d) => { const w = new Date(`${d}T00:00:00Z`).getUTCDay(); return w !== 0 && w !== 6 && !japan(Number(d.slice(0, 4))).has(d); };
const next = (d) => iso(Date.parse(`${d}T00:00:00Z`) + DAY);
const accepts = (d, name) => open(d) && (sameDay(name) || !(america(Number(d.slice(0, 4))).has(d) || (world(name) && boxing(Number(d.slice(0, 4))) === d)));
// 注文した日 → 申込日(order)と約定日(trade)。late=15:30をすぎてから注文した
function predict(date, name, late = false) {
  let order = late && open(date) ? next(date) : date; while (!accepts(order, name)) order = next(order);
  let trade = order; if (!sameDay(name)) do trade = next(trade); while (!open(trade));
  return { order, trade };
}
module.exports = { predict, sameDay, open };
};
M['ledger'] = (module) => {
// 家計簿の本体(スマホ版)。データは普通のオブジェクトで持ち、保存するときは vault.js がまるごと暗号化する。
// 支出(out)・収入(in)・振替(move)を1つの表に入れる。src=出ていった口座、dst=入った口座('' はまだ不明)
const C = require('./classify');
const { predict } = require('./calendar');

// 毎日の使い方とは別の支出(払う日が決まっているもの、たまにしかない大きなもの)
const NOTDAILY = ['住宅', '水道・光熱費', '通信費', '保険', '税・社会保障', '特別な支出', '投資', '自動車/自動車保険', '自動車/自動車税', '自動車/自動車ローン', '自動車/車検・整備'];
const EV = { manual: 1, flash: 2, final: 4, cardcsv: 8, paypay: 16, bank: 32, rec: 64, old: 128, gap: 256 }; // どこから来た記録か
const STATEMENT = EV.cardcsv | EV.paypay | EV.bank;
const ACCOUNTS = [['card', '楽天カード', 'card'], ['paypay', 'PayPay残高', 'pay'], ['paypaycard', 'PayPayカード', 'card'], ['rakuten', '楽天銀行', 'bank'], ['yucho', 'ゆうちょ銀行', 'bank'], ['rakutensec', '楽天証券', 'invest'], ['cash', '現金', 'cash']];

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayDiff = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
const text = (s, n = 100) => String(s ?? '').trim().slice(0, n);
class InputError extends Error {}
const must = (ok, msg) => { if (!ok) throw new InputError(msg); };
const money = (n) => Number.isSafeInteger(n) && Math.abs(n) <= 1e10;
const total = (list) => list.reduce((a, t) => a + t.amount, 0);

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}
const validMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

// 楽天カードでの投信の積立。使ったお金ではなく、楽天証券に移したお金として数える
const SEC = /楽天証券|ラクテンシ[ヨョ]ウケン/;
const NEAR = 14; // 同じお金か聞くのは、日付の差がこの日数まで。これより離れた分は、本人が選んだときだけまとめる
const LATE = 31; // 割り勘の買い物からこの日数までに、ぴったり同じ額が明細に入ってきたら、返ってきた分とみなす
const about = (n) => Math.max(100, Math.round(n / 10)); // 「だいたい同じ額」とみなす差(1割か100円)
// だれからの入金かわからない名前。ちがう相手がまざるので、分類を覚えて広げない
const NAMELESS = /^(振込|振替|振込入金|入金|預入|お預入れ|受取|受け取り|受け取った金額|送金|送金受取|通帳|カード)$/;
const LOST = '使途不明金'; // 残高を入れ直したときのずれを入れる分類
const REST = 'その他の収入'; // 分けていない収入が入るところ。名前は変えられない
const isTsumitate = (t) => t.kind === 'out' && t.src === 'card' && SEC.test(String(t.merchant).normalize('NFKC'));

// キャンセル・返金は、金額がマイナスの支出(積立ならマイナスの振替)として入れる。cancels=元の買い物の番号
const CANCEL = /キャンセル|キヤンセル|取り?消し?|返品|返金|ヘンキン/;
const isRefund = (t) => t.amount < 0 && t.kind !== 'in';
const bare = (s) => C.fold(s).replace(/^(paypay|ペイペイ)[*\-\/ ]*/, '').replace(/[(\[【]?(キヤンセル|取り?消し?|返品|返金|ヘンキン)(分|処理)?[)\]】]?/g, '');

// カード積立: 明細に出るのは13〜16日(カードの確認をした日)で、買うのは次の月(カードの引き落としの27日と同じ月)の1日・8日・12日のどれか。
// どの日かは積立を始めた時期で決まり、明細の日付は同じなので、明細だけでは見分けられない。休みなら次の営業日。公式の日程表(2025年10月〜2026年12月)と全部合うのを確認ずみ
// その口座が増えた額(減ったらマイナス)
const flow = (t, id) => (t.dst === id && t.kind !== 'out' ? t.amount : 0) - (t.src === id && t.kind !== 'in' ? t.amount : 0);
const isBuy = (t) => t.kind === 'move' && t.src === 'card' && t.dst === 'rakutensec';
// カード積立で買っている投信の候補。先頭が初めの値(画面で変えられる)。ratio は、同じ指数の投信(code)の値段にかける倍率(2026-12-28 の値段 19,764円 ÷ 44,419円)
const TSUMI = [{ name: '楽天・プラス・S&P500インデックス・ファンド', code: '03311187', like: true, ratio: 19764 / 44419 }, { name: 'eMAXIS Slim 米国株式(S&P500)', code: '03311187' },
  { name: 'eMAXIS Slim 全世界株式(オール・カントリー)', code: '0331418A' }, { name: '三菱UFJ 純金ファンド(ファインゴールド)', code: '03311112' }];
// 注文した日とみなす日(休みはとばす)
function orderDate(date, day, name) { const [y, m] = date.split('-').map(Number); return predict(new Date(Date.UTC(y, m, day)).toISOString().slice(0, 10), name).order; }

const PAY_BANK = { card: 'rakuten', paypaycard: 'yucho' }; // 引き落とし口座の初めの値(画面で変えられる)
// 楽天カードもPayPayカードも、月末しめ・次の月の27日払い(土日と4/29は次の営業日)
function debitDate(date) {
  const [y, m] = date.split('-').map(Number), d = new Date(Date.UTC(y, m, 27));
  while ([0, 6].includes(d.getUTCDay()) || (d.getUTCMonth() === 3 && d.getUTCDate() === 29)) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const blank = () => ({
  version: 1, nextTx: 1, nextRec: 1, tx: [], seen: [], mails: [], rules: [], recs: [], funds: [], buys: [], lots: [], buyDay: null, payBank: {}, priceAt: 0,
  settings: { foodBudget: 40000, includeEatingOut: true }, categories: [...C.CATEGORIES], subs: C.subsOf(), cats: 2,
  accounts: ACCOUNTS.map(([id, name, type]) => ({ id, name, type, an_amount: null, an_date: null, an_id: null })),
});

const own = (ids) => (t) => { // 自分の分。立て替えた分(lent)をのぞいた額。キャンセルは、元の買い物の自分の分と同じ割合だけ引く
  if (t.kind !== 'out') return t.amount;
  if (t.amount > 0) return t.amount - (t.lent || 0);
  const o = t.cancels && ids.get(t.cancels); return o?.lent ? t.amount + Math.round(o.lent * -t.amount / o.amount) : t.amount;
};

class Ledger {
  constructor(data) { this.load(data || blank()); }
  load(data) {
    must(data?.version === 1, 'このデータの形は読めないよ。アプリを新しくしてね');
    // 前の版で作った家計簿には楽天証券の口座がないので足す
    if (!data.accounts.some((a) => a.id === 'rakutensec')) {
      const i = data.accounts.findIndex((a) => a.id === 'cash');
      data.accounts.splice(i < 0 ? data.accounts.length : i, 0, { id: 'rakutensec', name: data.accounts.some((a) => a.name === '楽天証券') ? '楽天証券(CSV)' : '楽天証券', type: 'invest', an_amount: null, an_date: null, an_id: null });
    }
    for (const x of [...data.rules, ...(data.moves || [])]) for (const k of ['merchant', 'key', 'name']) if (x[k]) x[k] = C.join(x[k]);
    for (const t of data.tx) if (!t.fixed && isTsumitate(t)) Object.assign(t, { kind: 'move', dst: 'rakutensec', category: '' }); // 前に支出で入った分も直す(手で直した記録はそのまま)
    data.funds ??= []; data.buys ??= []; data.lots ??= []; data.buyDay ??= null; data.tsumi ??= TSUMI[0].name; data.dayUsed ??= 12; data.spots ??= []; data.nextSpot ??= 1; if (typeof data.payBank !== 'object' || !data.payBank) data.payBank = {}; // 前の版は全部のカードで1つだったので、カードごとの初めの口座から選び直す
    for (const f of data.funds) { f.from ??= data.accounts.find((a) => a.id === 'rakutensec').an_date || ymd(new Date()); f.plan ??= null; }
    for (const t of data.tx.filter((x) => x.ev === EV.paypay && /ポイント運用/.test(String(x.merchant || '').normalize('NFKC')))) { // ポイントは数えない。前の版で入った分は消す(手で入れた記録は残す)
      data.tx = data.tx.filter((x) => x !== t); for (const x of data.tx) for (const k of ['maybe_same', 'cancels', 'back']) if (x[k] === t.id) x[k] = null;
    }
    this.d = data; this.seen = new Set(data.seen); this.mails = new Set(data.mails);
    if (data.cats !== 2) this.renewCats(data);
    data.income ??= [...C.INCOME]; data.salary ??= C.INCOME[0]; // 収入の分類。salary=明細の給料を入れる分類(名前を変えたらついていく)
    if (!data.inRules) { // 前の版で直してあった収入の分類も覚えて、まだ分けていない同じ相手の分に使う
      data.inRules = []; for (const t of [...data.tx]) if (t.kind === 'in' && t.fixed && t.category !== REST && data.income.includes(t.category)) this.learnIn(t.merchant, t.category);
    }
    data.moves ??= []; this.bankMoves(); this.joinMoves(); this.findBacks();
    for (const t of data.tx) if (t.kind === 'out' && !t.fixed && t.category === '未分類') t.category = this.classify(t.merchant); // お店の言葉が増えたら、まだ分かれていない分も分ける
    this.pair();
  }
  dump() { return structuredClone({ ...this.d, seen: [...this.seen], mails: [...this.mails] }); }
  transaction(fn) {
    if (this.busy) return fn();
    const before = this.dump(); this.busy = true;
    try { const r = fn(); this.bankMoves(); this.joinMoves(); this.findBacks(); this.pair(); return r; } catch (e) { this.load(before); throw e; } finally { this.busy = false; }
  }
  // 銀行の明細に支出で入った、カードの引き落としとATMを振替に直す(使った分と二重になるため)。手で直した記録はそのまま
  bankMoves() {
    const banks = new Set(this.d.accounts.filter((a) => a.type === 'bank').map((a) => a.id)), learned = new Map(this.d.moves.map((m) => [m.key, m.to]));
    for (const t of this.d.tx) {
      const old = t.merchant, split = (t.merchant = C.join(old)) !== old; // 点が離れていたせいで、読みこむときに見分けられなかった分
      if (t.fixed || t.lent || t.cancels) continue;
      const n = String(t.merchant || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim(), atm = /^カード( |$)/.test(n);
      if (atm && t.kind === 'in' && t.dst === 'yucho') Object.assign(t, { kind: 'move', src: 'cash', category: '' });
      if (t.kind === 'out' && t.src === 'paypay' && t.ev & EV.paypay && t.amount > 0 && C.bankOf(t.merchant) !== null) Object.assign(t, { kind: 'move', dst: C.bankOf(t.merchant), category: '' }); // PayPayから銀行に戻した分
      const told = t.kind === 'out' && t.src && t.amount > 0 && this.moveTo(learned.get(C.shopKey(t.merchant)), t.src);
      if (told) { Object.assign(t, { kind: 'move', dst: told, category: '' }); continue; }
      if (t.kind !== 'out' || !banks.has(t.src) || t.amount <= 0) continue;
      const to = (atm && t.src === 'yucho' ? 'cash' : ''), m = n.replace(/ /g, '');
      const dst = to === 'cash' ? 'cash' : /(楽天|ラクテン)カ[^ァ-ヶ]ド/.test(m) ? 'card' : /(paypay|ペイペイ|ワイジェイ|ワイジエイ|yj|yahoo!?(japan)?|ヤフー|ヤフ-)カ[^ァ-ヶ]ド/.test(m) ? 'paypaycard' : split && !/デビット/.test(m) && /paypay|ペイペイ/.test(m) ? 'paypay' : '';
      if (dst) Object.assign(t, { kind: 'move', dst, category: '' });
    }
  }
  // 1回の振替が、出た口座の明細・入った口座の明細・手入力などから2件以上入っていたら、1件にまとめる(片方だけ入れれば両方の口座に効く)。
  // まとめる前の記録は parts に残して、splitMove で戻せる。同じ明細に2行あるもの、手入力どうしは、本当に2回かもしれないのでまとめない
  joinMoves() {
    const type = new Map(this.d.accounts.map((a) => [a.id, a.type])), bank = (id) => type.get(id) === 'bank';
    const spots = new Set(this.d.spots.map((s) => s.tx)), can = (t) => t.amount > 0 && !t.gap && !t.feeOf && !t.lent && !t.back && !t.cancels && !isBuy(t) && !spots.has(t.id) && !(t.ev & EV.rec);
    const ids = (t) => [t.id, ...(t.parts || []).map((p) => p.id)], paylike = (t) => /paypay|ペイペイ/.test(C.norm(t.merchant));
    const loose = (t) => t.kind === 'move' || (t.kind === 'out' ? (t.category === '未分類' && !t.fixed) || paylike(t) : t.category === REST && !t.fixed); // 分類を決めてある買い物や給料は、振替にしない
    const transfer = (t) => /振込|振替|送金|フリコミ|フリカエ|ソウキン/.test(C.norm(t.merchant));
    const pairOf = (a, b) => {
      const gap = dayDiff(a.date, b.date); if (gap > 3 || (a.apart || []).some((x) => ids(b).includes(x)) || (b.apart || []).some((x) => ids(a).includes(x))) return null;
      const src = a.src || b.src, dst = a.dst || b.dst; if ((a.src && b.src && a.src !== b.src) || (a.dst && b.dst && a.dst !== b.dst) || !src || !dst || src === dst) return null;
      const both = a.ev & b.ev;
      if (both & ~EV.bank) return null; // 同じ所からの2件
      // 銀行の明細どうしは、出た銀行と入った銀行の1行ずつのときだけ
      if (both && (a.parts || b.parts || !bank(src) || !bank(dst) || (a.kind === b.kind && a.kind !== 'move'))) return null;
      if (a.kind === 'move' && b.kind === 'move') return both && gap > 1 ? null : gap;
      if (a.kind !== 'move' && b.kind !== 'move') return both && gap <= 1 && a.kind !== b.kind && (transfer(a) || transfer(b)) ? gap : null;
      const [m, o] = a.kind === 'move' ? [a, b] : [b, a];
      return m.src && m.dst && (!both || gap <= 1) ? gap : null; // 支出・収入で入った方とは、両方の口座がわかっている振替だけ
    };
    for (;;) {
      const by = new Map(); for (const t of this.d.tx) if (can(t) && loose(t)) by.set(t.amount, [...(by.get(t.amount) || []), t]);
      const found = []; for (const l of by.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const gap = pairOf(l[i], l[j]); if (gap !== null) found.push([gap, l[i], l[j]]); }
      if (!found.length) break;
      const used = new Set(); // 日付が近い組からまとめる
      for (const [, a, b] of found.sort((x, y) => x[0] - y[0])) { if (used.has(a) || used.has(b)) continue; used.add(a); used.add(b); this.joinTwo(a, b); }
    }
    // PayPayから銀行に戻したお金は、何日かあとに、手数料の100円を引いて届くことがある
    const outs = this.d.tx.filter((t) => can(t) && t.kind === 'move' && t.src === 'paypay' && t.ev & EV.paypay && !(t.ev & EV.bank)).sort((a, b) => (a.date < b.date ? -1 : 1));
    for (const w of outs) {
      const b = this.d.tx.filter((t) => can(t) && t.kind === 'move' && t.src === 'paypay' && bank(t.dst) && t.ev & EV.bank && !(t.ev & EV.paypay) && (!w.dst || w.dst === t.dst) && [0, 100].includes(w.amount - t.amount) && t.date >= w.date && dayDiff(t.date, w.date) <= 7 && ![t, w].some((x) => (x.apart || []).some((i) => ids(x === t ? w : t).includes(i)))).sort((x, y) => (x.date < y.date ? -1 : 1))[0];
      if (!b) continue;
      const fee = w.amount - b.amount, id = w.id; if (!fee) { this.joinTwo(b, w); continue; }
      Object.assign(b, { parts: [...(b.parts || [structuredClone(b)]), ...(w.parts || [structuredClone(w)])], ev: b.ev | w.ev, maybe_same: b.maybe_same === id ? null : b.maybe_same }); delete w.parts;
      Object.assign(w, { kind: 'out', amount: fee, dst: '', merchant: 'PayPay 出金手数料', category: this.hasCat('その他/手数料') ? 'その他/手数料' : 'その他', maybe_same: null, feeOf: b.id });
    }
  }
  joinTwo(a, b) {
    const rank = (t) => (t.ev & EV.bank ? 3 : t.ev & STATEMENT ? 2 : t.ev & EV.manual ? 0 : 1), [o, t] = rank(a) >= rank(b) ? [a, b] : [b, a];
    const parts = [...(o.parts || [structuredClone(o)]), ...(t.parts || [structuredClone(t)])];
    Object.assign(o, { kind: 'move', category: '', src: o.src || t.src, dst: o.dst || t.dst, merchant: o.merchant || t.merchant, memo: o.memo || t.memo, fixed: o.fixed || t.fixed, ev: o.ev | t.ev, apart: [...(o.apart || []), ...(t.apart || [])], parts });
    if (t.extra || o.extra) o.extra = { ...t.extra, ...o.extra };
    this.d.tx = this.d.tx.filter((x) => x !== t);
    for (const x of this.d.tx) for (const k of ['maybe_same', 'cancels', 'back']) if (x[k] === t.id) x[k] = o.id;
    if (o.maybe_same === o.id) o.maybe_same = null;
  }
  // まちがってまとめたものを、元の記録に戻す。戻したものは、もうまとめない
  splitMove({ id }) {
    const t = this.get(id); must(t.parts, 'これは1件の記録だよ');
    const all = t.parts.map((p) => p.id), back = t.parts.map((p) => ({ ...p, category: p.kind === 'out' ? this.fit(p.category) : p.kind === 'in' && !this.d.income.includes(p.category) ? REST : p.category, maybe_same: null, apart: [...(p.apart || []), ...all.filter((x) => x !== p.id)] }));
    this.d.tx = this.d.tx.flatMap((x) => (x === t ? back : x.feeOf === id ? [] : [x])); this.pair();
  }
  // 覚えた行き先('bill'=カードの引き落とし、ほかは口座の番号)を口座にする。銀行と電子マネーから出たお金だけ
  moveTo(to, src) {
    const a = this.d.accounts, from = a.find((x) => x.id === src); if (!to || !from || !['bank', 'pay'].includes(from.type) || to === src) return '';
    return to === 'bill' ? (from.type === 'bank' ? ['card', 'paypaycard'].find((c) => this.payBank(c)?.id === src) || 'card' : '') : a.some((x) => x.id === to) ? to : '';
  }
  // お店の名前で「これは振替」と行き先を覚える
  setMove({ id, to }) {
    const t = this.get(id), key = C.shopKey(t.merchant), dst = this.moveTo(to, t.src); must(dst && t.kind === 'out' && t.amount > 0 && !t.lent, 'この記録は振替にできないよ');
    if (key) { this.forget({ merchant: key }); this.forgetMove({ key }); this.d.moves.push({ key, name: t.merchant, to }); }
    Object.assign(t, { kind: 'move', dst, category: '', fixed: 1 }); this.bankMoves(); this.joinMoves();
  }
  forgetMove({ key }) { this.d.moves = this.d.moves.filter((m) => m.key !== key); }
  firstTime(key) { if (this.seen.has(key)) return false; this.seen.add(key); return true; }

  // ---- 設定・分類・口座 ----
  saveSettings({ foodBudget, includeEatingOut }) {
    must(money(foodBudget) && foodBudget >= 0, '予算は0以上の整数で入れてね');
    this.d.settings = { foodBudget, includeEatingOut: Boolean(includeEatingOut) };
  }
  categories() { return [...this.d.categories]; }
  // 'c' は「大カテゴリ」か「大カテゴリ/小カテゴリ」
  hasCat(c) { const [b, s, ...x] = String(c ?? '').split('/'); return !x.length && this.d.categories.includes(b) && (s === undefined || this.d.subs[b].includes(s)); }
  // 消した小カテゴリは大カテゴリに、消した(名前を変えた)大カテゴリは未分類にする
  fit(c) { return this.hasCat(c) ? c : this.d.categories.includes(C.big(c)) ? C.big(c) : '未分類'; }
  classify(name) { return this.fit(C.classify(name, this.d.rules)); }
  addCategory(n) { this.d.categories.splice(this.d.categories.indexOf('その他'), 0, n); this.d.subs[n] = []; }
  // 前の版の分類を、大カテゴリと小カテゴリに直す。自分で足した分類は大カテゴリとして残す
  renewCats(d) {
    const own = (d.categories || []).filter((c) => !C.OLD.includes(c)).map((c) => [c, c.replaceAll('/', '・')]), mine = new Map(own);
    d.categories = [...C.CATEGORIES]; d.subs = C.subsOf(); d.cats = 2;
    for (const [, c] of own) if (!d.categories.includes(c)) this.addCategory(c);
    const to = (c) => mine.get(c) || C.renew(c);
    // 手で決めた大カテゴリは変えない。お店の名前から小カテゴリがわかるときだけ足す
    const finer = (c, name) => { const g = C.classify(name, []); return (!c.includes('/') && C.big(g) === c) || (c === C.EATOUT[0] && C.EATOUT.includes(g)) ? g : c; };
    for (const r of d.rules) r.category = finer(to(r.category), r.name);
    for (const r of d.recs) r.category = finer(to(r.category), r.name);
    for (const t of d.tx) if (t.kind === 'out') {
      const auto = !t.fixed && !mine.has(t.category) ? this.classify(t.merchant) : '未分類';
      t.category = this.fit(auto !== '未分類' ? auto : finer(to(t.category), t.merchant));
    }
    for (const t of d.tx) if (t.kind === 'out' && t.cancels && !t.fixed) t.category = d.tx.find((o) => o.id === t.cancels)?.category || t.category;
  }
  // old: 名前を変える分類(なければ追加)。parent: 小カテゴリを足す大カテゴリ
  saveCategory({ old, name, parent }) {
    const n = text(name, 20), d = this.d, [b, s] = String(old || parent || '').split('/');
    must(n && n !== '振替' && !this.d.income.includes(n), '分類の名前を入れてね');
    must(!n.includes('/'), '名前に「/」は使えないよ');
    if (parent || s !== undefined) { // 小カテゴリ
      must(d.categories.includes(b) && b !== '未分類' && (!old || this.hasCat(old)), 'その分類は見つからないよ');
      if (n === s) return;
      must(!d.subs[b].includes(n) && n !== b, '同じ名前の分類があるよ');
      if (!old) { const i = d.subs[b].indexOf('その他'); d.subs[b].splice(i < 0 ? d.subs[b].length : i, 0, n); return; }
      must(!C.EATOUT.includes(old), 'この名前は食費の計算で使うから変えられないよ');
      d.subs[b][d.subs[b].indexOf(s)] = n; this.moveCat((c) => (c === old ? `${b}/${n}` : c)); return;
    }
    if (n === old) return;
    must(!d.categories.includes(n), '同じ名前の分類があるよ');
    if (!old) { this.addCategory(n); return; }
    must(d.categories.includes(old) && !C.LOCKED.includes(old), 'この分類は変えられないよ');
    d.categories[d.categories.indexOf(old)] = n; d.subs[n] = d.subs[old]; delete d.subs[old];
    this.moveCat((c) => (C.big(c) === old ? n + c.slice(old.length) : c));
  }
  // 並べかえ。parent があれば小カテゴリ。「未分類」はいつも最後
  // ---- 収入の分類(小カテゴリはなし) ----
  saveIncome({ old, name }) {
    const n = text(name, 20), d = this.d; must(n && n !== '振替' && n !== '未分類', '分類の名前を入れてね'); must(!n.includes('/'), '名前に「/」は使えないよ');
    if (n === old) return;
    must(!d.income.includes(n) && !d.categories.includes(n), '同じ名前の分類があるよ');
    if (!old) { d.income.splice(d.income.indexOf(REST), 0, n); return; }
    must(d.income.includes(old) && old !== REST, 'この分類は変えられないよ');
    d.income[d.income.indexOf(old)] = n; if (d.salary === old) d.salary = n;
    for (const t of d.tx) if (t.kind === 'in' && t.category === old) t.category = n;
    for (const r of d.inRules) if (r.category === old) r.category = n;
  }
  sortIncome({ list }) {
    const now = this.d.income; must(Array.isArray(list) && list.length === now.length && new Set(list).size === now.length && list.every((c) => now.includes(c)), 'うまく並べかえられなかったよ。もう一回ためしてね');
    this.d.income = [...list];
  }
  deleteIncome({ name }) {
    const d = this.d; must(d.income.includes(name) && name !== REST, 'この分類は消せないよ');
    d.income = d.income.filter((c) => c !== name); if (d.salary === name) d.salary = REST; d.inRules = d.inRules.filter((r) => r.category !== name);
    for (const t of d.tx) if (t.kind === 'in' && t.category === name) t.category = REST;
  }
  // 明細から入った収入の分類。前に同じ名前で直した分類 → 給料 → その他の収入
  incomeOf(r) {
    const d = this.d, key = C.shopKey(r.merchant), c = r.category === C.INCOME[0] ? d.salary : r.category, rule = d.inRules.find((x) => x.merchant === key);
    return rule ? rule.category : d.income.includes(c) ? c : REST;
  }
  // 直した収入の分類を覚えて、同じ相手からの今までの分にも使う。old=直す前の分類(同じ分類だったものは、手で選んであっても一緒に変える)
  learnIn(name, category, old = null) {
    const d = this.d, key = C.shopKey(name); if (!key || NAMELESS.test(key)) return;
    this.forgetIn({ merchant: key }); d.inRules.push({ merchant: key, name, category });
    for (const t of d.tx) if (t.kind === 'in' && C.shopKey(t.merchant) === key && (!t.fixed || t.category === old)) t.category = category;
  }
  forgetIn({ merchant }) { this.d.inRules = this.d.inRules.filter((r) => r.merchant !== merchant); }
  sortCategory({ parent, list }) {
    const d = this.d, now = parent ? d.subs[parent] : d.categories.filter((c) => c !== '未分類');
    must(Array.isArray(now) && Array.isArray(list) && list.length === now.length && new Set(list).size === now.length && list.every((c) => now.includes(c)), 'うまく並べかえられなかったよ。もう一回ためしてね');
    if (parent) d.subs[parent] = [...list]; else d.categories = [...list, '未分類'];
  }
  moveCat(fn) { const d = this.d; for (const x of [...d.tx.filter((t) => t.kind === 'out'), ...d.rules, ...d.recs]) x.category = fn(x.category); }
  // 小カテゴリを消すと記録は大カテゴリに残る。大カテゴリを消すと「未分類」になる
  deleteCategory({ name }) {
    const d = this.d, [b, s] = String(name ?? '').split('/');
    must(this.hasCat(name) && !C.LOCKED.includes(name), 'この分類は消せないよ');
    if (s !== undefined) { d.subs[b] = d.subs[b].filter((x) => x !== s); this.moveCat((c) => (c === name ? b : c)); return; }
    d.categories = d.categories.filter((c) => c !== name); delete d.subs[name]; d.rules = d.rules.filter((r) => C.big(r.category) !== name);
    for (const t of d.tx) if (t.kind === 'out' && C.big(t.category) === name) { t.category = '未分類'; t.fixed = 0; }
    for (const r of d.recs) if (C.big(r.category) === name) r.category = '未分類';
  }
  forget({ merchant }) { this.d.rules = this.d.rules.filter((r) => r.merchant !== merchant); }

  // balance: null=残高を使わない / 数字=今の残高(カードは、これから引き落とされる金額)
  // gain: 証券だけ。今のプラスマイナス(評価損益)。null=わからない
  saveAccount({ id, name, type, balance, gain = null }, now = new Date()) {
    const n = text(name, 30), accs = this.d.accounts;
    must(n, '口座の名前を入れてね');
    must(balance === null || money(balance), '残高を数字で入れてね');
    const cur = id ? accs.find((a) => a.id === id) : null;
    must(!id || cur, 'その口座は見つからないよ');
    const ty = cur ? cur.type : type;
    must(gain === null || money(gain), 'プラスマイナスを数字で入れてね');
    must(['bank', 'pay', 'card', 'cash', 'invest'].includes(ty), '口座の種類を選んでね');
    must(!accs.some((a) => a.name === n && a.id !== id), '同じ名前の口座があるよ');
    const a = cur || { id: `a${Date.now().toString(36)}`, type: ty, an_amount: null, an_date: null, an_id: null };
    a.name = n;
    if (!cur) accs.push(a);
    const v = balance === null ? null : ty === 'card' ? -balance : balance;
    if (ty === 'invest') a.gain = v === null ? null : gain;
    if (a.id === 'rakutensec') { // 入れた残高は、今の値段での残高。約定した分が楽天証券に出るのは次の朝なので、今日買った分はまだ入っていない
      for (const f of this.d.funds) f.base = f.nav || f.base;
      for (const b of this.d.buys) if (b.date < ymd(now)) for (const p of b.parts) p.base = this.d.funds.find((f) => f.id === p.fund)?.nav || p.base;
    }
    if (v === null) {
      Object.assign(a, { an_amount: null, an_date: null, an_id: null }); delete a.an_from;
      if (a.id === 'rakutensec') this.dropGuess(); // カードで払った分から計算し直す
    }
    else if (ty === 'invest' || v !== this.balance(a, ymd(now))) {
      const today = ymd(now), was = a.an_amount === null ? null : { amount: a.an_amount, date: a.an_date, id: a.an_id };
      const from = a.an_date === today && a.an_from !== undefined ? a.an_from : was; // 同じ日に何度も直したら、その日の最初から数え直す(打ちまちがいをずれにしない)
      const gap = ['bank', 'pay', 'cash'].includes(ty) && from;
      let t = gap && this.d.tx.find((x) => x.gap?.acc === a.id && x.gap.to.date === today);
      if (gap && !t) this.d.tx.push(t = { id: this.d.nextTx++, kind: 'move', date: today, amount: 0, merchant: '残高のずれ', category: '', fixed: 1, src: '', dst: '', memo: '', ev: EV.gap, maybe_same: null });
      Object.assign(a, { an_amount: v, an_date: today, an_id: this.d.nextTx - 1, an_from: from });
      if (gap) { t.gap = { acc: a.id, from, to: { amount: v, date: today, id: a.an_id }, cards: this.d.accounts.filter((c) => c.type === 'card' && this.payBank(c.id)?.id === a.id).map((c) => c.id) }; this.gaps(); }
      for (const t of this.d.tx) if (t.extra?.[a.id]) t.extra[a.id] = 'done'; // 足した分は、入れ直した残高にもう入っている
    }
  }
  // 残高を入れ直したときのずれ(使途不明金)。前の残高と今の残高のあいだの記録で説明できない分。減っていたら支出、増えていたら収入。
  // あとから明細などで記録が増えたら、その分だけ減らす(二重に数えない)。0になったら消す
  gaps() {
    const d = this.d;
    for (const t of [...d.tx]) {
      if (!t.gap) continue;
      if (t.back || t.lent || !d.accounts.some((a) => a.id === t.gap.acc)) { delete t.gap; continue; }
      const left = this.gapOf(t.gap), kind = left < 0 ? 'out' : 'in';
      if (!left) { d.tx = d.tx.filter((x) => x !== t); continue; }
      if (kind === 'in' && t.kind !== 'in' && !d.income.includes(LOST)) d.income.splice(d.income.indexOf(REST), 0, LOST);
      if (kind !== t.kind) { const b = d.categories.find((c) => d.subs[c]?.includes(LOST)); t.category = kind === 'in' ? LOST : b ? `${b}/${LOST}` : 'その他'; }
      Object.assign(t, { kind, amount: Math.abs(left), src: kind === 'out' ? t.gap.acc : '', dst: kind === 'in' ? t.gap.acc : '' });
    }
  }
  gapOf({ acc, from, to, cards }) {
    const txs = this.d.tx.filter((t) => !t.gap), after = (t) => t.date > from.date || (t.date === from.date && t.id > from.id);
    let left = to.amount - from.amount - txs.reduce((n, t) => n + (after(t) && (t.date < to.date || (t.date === to.date && t.id <= to.id) || t.inBal?.[acc] === to.date) ? flow(t, acc) : 0), 0);
    // 銀行の明細がまだなくても、そのあいだに引き落とされたはずのカードの分は、ずれにしない(使った分はもう支出に入っている)
    for (const card of cards) {
      const bills = new Map(), debits = txs.filter((t) => t.kind === 'move' && t.dst === card && t.amount > 0).map((t) => t.date);
      for (const t of txs) { const f = flow(t, card), day = f && !(t.kind === 'move' && t.dst === card) ? debitDate(t.date) : ''; if (day > from.date && day <= to.date && !debits.some((x) => x >= day && x < debitDate(day))) bills.set(day, (bills.get(day) || 0) - f); }
      for (const b of bills.values()) if (b > 0 && Math.abs(left + b) < Math.abs(left)) left += b;
    }
    // 残高を入れた日の明細があとから入ったら、ずれの中身だったとみなす(残高からも、もう一度引かない)
    for (const t of txs) if (t.ev & STATEMENT && t.date === to.date && t.id > to.id && !t.inBal?.[acc]) { const f = flow(t, acc); if (f && Math.sign(f) === Math.sign(left) && Math.abs(f) <= Math.abs(left)) { t.inBal = { ...t.inBal, [acc]: to.date }; left -= f; } }
    return left;
  }
  // 証券で、残高を入れた日より前の入出金は「もう残高に入っている」とみて足さない。入っていなかったら、1件ずつ足せる(on=false で戻す)
  setExtra({ account, id, on }, now = new Date()) {
    const a = this.d.accounts.find((x) => x.id === account), t = this.get(id);
    must(a?.type === 'invest' && a.an_amount !== null, '先に今の残高を入れてね');
    must(flow(t, account) && this.dayFor(a, t) <= ymd(now) && !this.counted(a, t, ymd(now)), 'これはもう残高に入ってるよ');
    must(!on || !t.extra?.[account], 'これはもう残高に足してあるよ');
    if (on) t.extra = { ...t.extra, [account]: 'on' }; else if (t.extra) delete t.extra[account];
  }
  // カード積立は、カードで払った時点で残高に足す。ただし入れた残高に入っているかどうかは、買った日で見分ける
  // 取引履歴のCSVの残高は「約定した分の払った額」なので、自分で書き込んだ買い物も約定日で見分ける
  spotTx(t) { return this.d.lots.length ? this.d.spots.find((s) => s.tx === t.id) : null; }
  dayFor(a, t) { if (a.id !== 'rakutensec') return t.date; const s = this.spotTx(t); return s ? this.spotDay(s) : isBuy(t) ? this.buyDate(t) : t.date; }
  // 残高を入れたあとの入出金として、残高に数えているか
  counted(a, t, today) {
    if (t.date > today) return false;
    if (a.an_amount === null) return a.id === 'rakutensec'; // 楽天証券は、残高を入れていなくても記録を足していく
    const day = this.dayFor(a, t);
    return a.id === 'rakutensec' && (isBuy(t) || this.spotTx(t)) ? day >= a.an_date : day > a.an_date || (day === a.an_date && t.id > a.an_id && t.inBal?.[a.id] !== day);
  }
  deleteAccount({ id }) {
    must(!ACCOUNTS.some((a) => a[0] === id), '最初からある口座は消せないよ');
    this.d.accounts = this.d.accounts.filter((a) => a.id !== id); this.d.moves = this.d.moves.filter((m) => m.to !== id);
    for (const x of [...this.d.tx, ...this.d.recs]) { if (x.src === id) x.src = ''; if (x.dst === id) x.dst = ''; }
  }
  // 残高 = 入れた残高 + それより後の入出金
  // 電子マネーの残高を、入れてもらわなくても記録から出す。使った記録が始まった日から足し引きする(それより前のチャージは、もう使ったかもしれないので数えない)。
  // 残高はマイナスにならないので、途中でマイナスになる分は、始めから入っていたお金とみなす
  payAuto(a, today) {
    const own = this.d.tx.filter((t) => t.date <= today && flow(t, a.id)), from = own.filter((t) => t.kind !== 'move').map((t) => t.date).sort()[0];
    if (!from) return null;
    const days = new Map(); for (const t of own) if (t.date >= from) days.set(t.date, (days.get(t.date) || 0) + flow(t, a.id));
    let sum = 0, low = 0; for (const d of [...days.keys()].sort()) { sum += days.get(d); low = Math.min(low, sum); }
    return sum - low;
  }
  balance(a, today) {
    if (a.an_amount === null && a.type === 'pay') return this.payAuto(a, today);
    if (a.an_amount === null && a.id !== 'rakutensec') return null;
    const moved = this.d.tx.reduce((n, t) => n + (this.counted(a, t, today) || (t.extra?.[a.id] === 'on' && this.dayFor(a, t) <= today) ? flow(t, a.id) : 0), 0);
    if (a.an_amount === null) return moved > 0 ? moved + this.autoMove() : null; // 積み立てたり移したりした金額の合計+積み立てた分の値動き
    return a.an_amount + (a.id === 'rakutensec' ? this.fundMove() : 0) + moved;
  }

  // ---- 投信 ----
  // funds: { id, code, name, units(口数), base(残高を入れたときの値段), nav(今の値段), date(その日付), from(口数を入れた日), plan(毎月の積立額) }。値段は1万口あたり
  // buys: カード積立で買った分 { tx, date(買った日), parts: [{ fund, units, base(買った日の値段) }] }
  // lots: 1回ずつの買った記録 { name, date(約定日), nav(買った値段), units, yen(払った額) }。約定日と損益を見せるため。売った分は、平均の値段で減らす
  // like/ratio: 値段の一覧にない投信。同じ指数の投信(code)の値段に ratio をかける。anchor=倍率を決めるための、本当の値段がわかっている日
  // guess: 残高も口数も入れていないとき、カードで払った日から約定日を予測して計算するための投信。口数は buys の分だけ
  // 自分で書き込んだ買い物(spots)の投信も、まだなければここで足す。残高のCSVや取引履歴のCSVより前の買い物は、もうCSVに入っているので足さない
  missing() {
    const a = this.d.accounts.find((x) => x.id === 'rakutensec'), csv = this.d.funds.some((f) => !f.guess), names = a.an_amount === null && !csv && this.d.tx.some(isBuy) ? [this.d.tsumi] : [];
    for (const s of this.d.spots) if (!csv || this.spotDay(s) >= a.an_date) names.push(s.name);
    return TSUMI.filter((x) => names.includes(x.name) && !this.fundOf(x.name));
  }
  spotDay(s) { return this.d.buys.find((b) => b.tx === `s${s.id}`)?.date || predict(s.date, s.name, s.late).trade; }
  fundOf(name) { return this.d.funds.find((f) => C.norm(f.name).startsWith(C.norm(name))) || null; }
  guess() {
    const list = this.missing(); if (!list.length) return false;
    for (const x of list) this.d.funds.push({ id: Math.max(0, ...this.d.funds.map((f) => f.id)) + 1, plan: null, ...x, units: 0, base: null, nav: null, date: null, from: '2000-01-01', guess: true });
    this.d.priceAt = 0; return true;
  }
  // ---- 自分で好きに買った投信 ----
  // spots: { id, name, date(買った日), yen, late(15:30すぎ), src(お金の出どころ), tx(残高に足した記録の番号。証券に入れてあったお金なら null) }
  spotNames() { return [...new Set([...TSUMI.map((x) => x.name), ...this.d.funds.filter((f) => f.code && !TSUMI.some((x) => C.norm(f.name).startsWith(C.norm(x.name)))).map((f) => f.name)])]; }
  predict({ name, date, late }) { must(validDate(date), '日付がおかしいよ'); return predict(date, name, late === true); }
  saveSpot({ id, name, date, amount, late, src }, now = new Date()) {
    must(this.spotNames().includes(name), '投信を選んでね'); must(money(amount) && amount > 0, '金額は1以上の整数で入れてね');
    must(validDate(date) && date >= '2010-01-01' && date <= ymd(now), '買った日は、今日までの日付で入れてね');
    must(src === 'inside' || src === '' || this.d.accounts.some((a) => a.id === src && a.type !== 'invest'), 'お金の出どころを選んでね');
    if (id) this.deleteSpot({ id });
    const tx = src === 'inside' ? null : this.add({ kind: 'move', date, amount, merchant: name, src, dst: 'rakutensec' }, 'manual').id;
    this.d.spots.push({ id: id || this.d.nextSpot++, name, date, yen: amount, late: late === true, src, tx }); this.pair(); this.guess(); this.d.priceAt = 0;
  }
  deleteSpot({ id }) {
    const s = this.d.spots.find((x) => x.id === id); must(s, 'その記録は見つからないよ');
    this.dropSpot(s); const t = s.tx && this.d.tx.find((x) => x.id === s.tx);
    if (t && t.ev === EV.manual) this.remove({ id: t.id }); else if (t) t.ev &= ~EV.manual; // 銀行の明細とまとまっていたら、明細の分は残す
  }
  dropSpot(s) { this.d.spots = this.d.spots.filter((x) => x !== s); this.d.buys = this.d.buys.filter((b) => b.tx !== `s${s.id}`); this.d.funds = this.d.funds.filter((f) => !f.guess || f.units || this.d.buys.some((b) => b.parts.some((p) => p.fund === f.id))); this.d.priceAt = 0; }
  // 残高を入れていないときの値動き。画面の投信ごとの損益と1円もずれないように、同じ計算を使う
  autoMove() { const g = this.d.funds.map((f) => this.fundGain(f)).filter((f) => f.lots.length); return g.length && g.every((f) => f.gain !== null) ? g.reduce((n, f) => n + f.gain, 0) : this.fundMove(); }
  dropGuess() { this.d.funds = this.d.funds.filter((f) => !f.guess); this.d.buys = []; this.d.priceAt = 0; }
  setTsumi({ name }) {
    must(TSUMI.some((x) => x.name === name), '投信を選んでね'); must(this.d.accounts.find((a) => a.id === 'rakutensec').an_amount === null, '残高を入れたあとは、「口座・サービス」の投信で直してね');
    this.d.tsumi = name; this.dropGuess(); this.guess();
  }
  // 残高を入れてから(そのあと買った分は、買った日から)値段が動いた分。残高とプラスマイナスの両方に足す
  fundMove() {
    const f = new Map(this.d.funds.map((x) => [x.id, x]));
    return Math.round(this.d.funds.reduce((n, x) => n + (x.nav && x.base ? x.units * (x.nav - x.base) / 10000 : 0), 0)
      + this.d.buys.flatMap((b) => b.parts).reduce((n, p) => n + (f.get(p.fund)?.nav ? p.units * (f.get(p.fund).nav - p.base) / 10000 : 0), 0));
  }
  unitsOf(f) { return f.units + this.d.buys.flatMap((b) => b.parts).reduce((n, p) => n + (p.fund === f.id ? p.units : 0), 0); }
  order(t) { const o = t.cancels && this.d.tx.find((x) => x.id === t.cancels); return orderDate((o || t).date, this.day(), this.planOf(t)?.[0][0].name || this.d.tsumi); } // 積立のキャンセルは、元の積立と同じ日で打ち消す
  // 買う日。選んでいなければ、いちばん古い積立の記録から決める(2021年6月までに始めた=1日、2024年8月までに始めた=8日)。わからなければ12日
  day() {
    if (this.d.buyDay) return this.d.buyDay;
    const first = this.d.tx.reduce((m, t) => (isBuy(t) && t.date < m ? t.date : m), '9999'); return first < '2021-07' ? 1 : first < '2024-09' ? 8 : 12;
  }
  // 買う日が変わったら、約定日と値段を調べ直す
  checkDay() { const day = this.day(); if (day !== this.d.dayUsed) { this.d.dayUsed = day; this.d.buys = []; this.d.priceAt = 0; } }
  buyDate(t) { return this.d.buys.find((b) => b.tx === t.id)?.date || this.order(t); }
  setBuyDay({ day }) { must(day === null || (Number.isInteger(day) && day >= 1 && day <= 28), '買う日を選んでね'); this.d.buyDay = day; this.d.dayUsed = this.day(); this.d.buys = []; this.d.priceAt = 0; } // null=自動
  // 取引履歴のCSV。約定日と値段は本物なので、全部入れかえる
  setTrades(list, date) {
    const a = this.d.accounts.find((x) => x.id === 'rakutensec'), by = new Map();
    for (const t of [...list].sort((x, y) => (x.date === y.date ? x.sell - y.sell : x.date < y.date ? -1 : 1))) {
      const l = by.get(t.name) || by.set(t.name, []).get(t.name);
      if (!t.sell) { l.push({ name: t.name, date: t.date, nav: t.nav, units: t.units, yen: t.yen, auto: t.auto }); continue; }
      const all = l.reduce((n, x) => n + x.units, 0); must(t.units <= all, '売った口数のほうが多いよ。取引履歴の期間を「すべて」にして、保存し直してね');
      for (const x of l) { x.units *= 1 - t.units / all; x.yen *= 1 - t.units / all; }
      if (t.units === all) l.length = 0;
    }
    const own = [...by].filter(([, l]) => l.length).map(([name, l]) => ({ name, l, units: Math.round(l.reduce((n, x) => n + x.units, 0)), yen: l.reduce((n, x) => n + x.yen, 0) }));
    const old = new Map(this.d.funds.map((f) => [f.name, f])), sameAll = a.an_amount !== null && own.length === old.size && own.every((o) => old.has(o.name) && Math.abs(this.unitsOf(old.get(o.name)) - o.units) <= 1);
    if (sameAll) for (const o of own) { const f = old.get(o.name); this.settle(f); f.units = o.units; } // 残高はもう合っている(株や預り金も入っているかもしれない)
    else {
      this.d.funds = own.map((o, i) => ({ id: i + 1, code: '', name: o.name, units: o.units, base: o.yen * 10000 / o.units, nav: null, date: null, from: date, plan: old.get(o.name)?.plan ?? null }));
      this.d.buys = []; // 残高=払った額。値段が取れたら、買った値段との差が損益として足される
      Object.assign(a, { an_amount: Math.round(own.reduce((n, o) => n + o.yen, 0)), gain: 0, an_date: date, an_id: Number.MAX_SAFE_INTEGER });
      for (const t of this.d.tx) if (t.extra) delete t.extra[a.id];
    }
    this.d.lots = own.flatMap((o) => o.l);
    const auto = this.d.lots.filter((x) => x.auto), last = auto.reduce((m, x) => (x.date > m ? x.date : m), '').slice(0, 7), dd = auto.filter((x) => dayDiff(x.date, date) <= 370).map((x) => Number(x.date.slice(8)));
    for (const f of this.d.funds) {
      const l = this.d.lots.filter((x) => x.name === f.name), z = l.at(-1); f.anchor = { date: z.date, nav: z.nav };
      const m = l.filter((x) => x.auto && x.date.startsWith(last)); if (last && m.length) f.plan = Math.round(m.reduce((n, x) => n + x.yen, 0)); // いちばん新しい月の積立額
    }
    if (!this.d.buyDay && dd.length) { const lo = Math.min(...dd), hi = Math.max(...dd); if (hi - lo <= 7) this.d.buyDay = lo >= 12 ? (lo <= 16 ? 12 : null) : lo >= 8 ? 8 : 1; } // 休みでずれるので、いちばん早い日で決める
    this.d.priceAt = 0;
  }
  // 1つの投信の、1回ずつの約定日と損益
  lotsOf(f) {
    const later = this.d.buys.flatMap((b) => b.parts.filter((p) => p.fund === f.id).map((p) => ({ spot: this.d.spots.find((s) => `s${s.id}` === b.tx), paid: this.d.tx.find((t) => t.id === b.tx)?.date, date: b.date, nav: p.nav ?? p.base, units: p.units, yen: p.yen ?? Math.round(p.units * p.base / 10000) })));
    return [...this.d.lots.filter((x) => x.name === f.name), ...later].sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => {
      const value = f.nav ? Math.round(x.units * f.nav / 10000) : null, yen = Math.round(x.yen);
      return { ...(x.paid && { paid: x.paid }), ...(x.spot && { spot: x.spot.id, bought: x.spot.date }), date: x.date, nav: Math.round(x.nav), units: Math.round(x.units), yen, value, gain: value === null ? null : value - yen };
    });
  }
  fundGain(f) {
    const lots = this.lotsOf(f), units = lots.reduce((n, x) => n + x.units, 0), fit = lots.length > 0 && Math.abs(units - this.unitsOf(f)) <= lots.length, cost = total(lots.map((x) => ({ amount: x.yen })));
    return { lots, fit, cost, gain: fit && f.nav ? Math.round(this.unitsOf(f) * f.nav / 10000) - cost : null };
  }
  // CSVのときは全部入れかえる(同じ投信が特定とNISAに分かれていたらまとめる)
  setHoldings(list, date) {
    const m = new Map(), old = new Map(this.d.funds.map((f) => [f.name, f]));
    for (const f of this.d.funds) this.keep(f);
    for (const h of list) { const o = m.get(h.name); if (o) o.units += h.units; else m.set(h.name, { id: m.size + 1, code: '', name: text(h.name), units: h.units, base: h.nav, nav: null, date: null, from: date, plan: old.get(text(h.name))?.plan ?? null, anchor: old.get(text(h.name))?.anchor }); }
    this.d.funds = [...m.values()]; this.d.buys = []; this.d.priceAt = 0;
  }
  saveFund({ id, fund, units, plan = null }, now = new Date()) {
    must(this.d.accounts.find((a) => a.id === 'rakutensec').an_amount !== null, '先に「資産」の楽天証券に、今の残高とプラスマイナスを入れてね');
    must(Number.isSafeInteger(units) && units > 0 && units <= 1e11, '口数を1以上の整数で入れてね');
    must(plan === null || (money(plan) && plan > 0), '積立額を1以上の整数で入れてね');
    this.d.priceAt = 0;
    if (id) {
      const f = this.d.funds.find((x) => x.id === id); must(f, 'その投信は見つからないよ');
      f.plan = plan;
      if (units !== this.unitsOf(f)) { this.settle(f); f.units = units; f.from = ymd(now); }
      return;
    }
    must(fund?.code && fund.nav > 0, '投信を選んでね');
    must(!this.d.funds.some((f) => f.code === fund.code && !f.like), 'その投信はもう入ってるよ');
    this.d.funds.push({ id: Math.max(0, ...this.d.funds.map((f) => f.id)) + 1, code: fund.code, name: text(fund.name), units, base: fund.nav, nav: fund.nav, date: fund.date, from: ymd(now), plan });
  }
  deleteFund({ id }) { const f = this.d.funds.find((x) => x.id === id); must(f, 'その投信は見つからないよ'); this.settle(f); this.d.funds = this.d.funds.filter((x) => x !== f); this.d.lots = this.d.lots.filter((x) => x.name !== f.name); }
  // 積立で買った分の約定日と値段を、買った記録に移しておく
  keep(f) { if (f.guess) return; for (const b of this.d.buys) for (const p of b.parts) if (p.fund === f.id && p.nav) this.d.lots.push({ name: f.name, date: b.date, nav: p.nav, units: p.units, yen: p.yen, auto: true }); }
  // ここまでに動いた分を残高に入れて、積立で増えた分の口数の記録もまとめる
  settle(f) {
    const a = this.d.accounts.find((x) => x.id === 'rakutensec'), before = this.fundMove();
    if (f.nav) f.base = f.nav; this.keep(f);
    for (const b of this.d.buys) b.parts = b.parts.filter((p) => p.fund !== f.id);
    const d = before - this.fundMove(); if (a.an_amount !== null) a.an_amount += d; if (a.gain != null) a.gain += d;
  }
  // 同じ指数の投信の値段で計算する投信のうち、まだ倍率がないもの
  unscaled() { return this.d.funds.filter((f) => f.like && !f.ratio && f.anchor).map((f) => ({ id: f.id, date: f.anchor.date })); }
  setRatio(id, then, latest) {
    const f = this.d.funds.find((x) => x.id === id), p = then.find((x) => x.code === f?.code), now = latest.find((x) => x.code === f?.code); if (!p || !now) return;
    f.ratio = f.anchor.nav / p.nav; f.nav = Math.round(now.nav * f.ratio); f.date = now.date;
  }
  setPrices(list, find, like = () => '', at = Date.now()) {
    for (const f of this.d.funds) {
      const near = this.d.lots.some((x) => x.name === f.name) ? null : f.base; // 買った記録があるときの base は昔の値段のことがある
      let p = f.code ? list.find((x) => x.code === f.code) : find(f.name, list, near);
      if (!f.code && !p && f.anchor && like(f.name)) { f.code = like(f.name); f.like = true; }
      if (f.like) { if (!f.ratio) continue; p &&= { ...p, nav: Math.round(p.nav * f.ratio) }; }
      if (p && (!f.date || p.date >= f.date)) Object.assign(f, { code: p.code, nav: p.nav, date: p.date, base: f.base ?? p.nav });
    }
    this.d.priceAt = at;
  }
  // どの投信の積立か。積立額が合うもの → 全部の合計が合えば分ける → 1つしか持っていなければそれ。わからなければ null
  planOf(t) {
    if (t.amount < 0) return this.planOf({ ...t, amount: -t.amount })?.map(([f, yen]) => [f, -yen]) ?? null;
    const fs = this.d.funds, hit = fs.filter((f) => f.plan === t.amount);
    if (hit.length) { const twins = this.d.tx.filter((x) => isBuy(x) && x.date.slice(0, 7) === t.date.slice(0, 7) && x.amount === t.amount); return [[hit[Math.max(0, twins.indexOf(t)) % hit.length], t.amount]]; }
    const planned = fs.filter((f) => f.plan);
    if (planned.length > 1 && planned.reduce((n, f) => n + f.plan, 0) === t.amount) return planned.map((f) => [f, f.plan]);
    const pick = this.fundOf(this.d.tsumi) || (fs.length === 1 && !fs[0].guess ? fs[0] : null); // 積立額がわからないときは、選んである投信とみなす
    return pick ? [[pick, t.amount]] : null;
  }
  // 値段を調べる必要のある積立。latest=値段が出ているいちばん新しい日
  buysToPrice(latest) {
    const from = this.d.funds.filter((f) => f.code).reduce((m, f) => (f.from < m ? f.from : m), '9999');
    return this.d.tx.filter((t) => isBuy(t) && this.order(t) <= latest && dayDiff(this.order(t), from) * (this.order(t) < from ? 1 : 0) <= 10 && !this.d.buys.some((b) => b.tx === t.id) && this.planOf(t)?.every(([f]) => f.code)).map((t) => ({ id: t.id, order: this.order(t) }))
      .concat(this.d.spots.filter((s) => !this.d.buys.some((b) => b.tx === `s${s.id}`) && this.fundOf(s.name)?.code).map((s) => ({ id: `s${s.id}`, order: predict(s.date, s.name, s.late).order })).filter((s) => s.order <= latest));
  }
  // first=注文した日の値段、next=次の営業日の値段(まだなら null)。sameDay(名前)=注文した日の値段で買う投信か
  recordBuy(id, first, next, sameDay) {
    const t = this.d.tx.find((x) => x.id === id), s = this.d.spots.find((x) => `s${x.id}` === id), plan = s ? this.fundOf(s.name) && [[this.fundOf(s.name), s.yen]] : t && isBuy(t) && this.planOf(t); if (!plan || this.d.buys.some((b) => b.tx === id)) return;
    const anchor = this.d.accounts.find((a) => a.id === 'rakutensec').an_date || '', parts = []; let date = '';
    for (const [f, yen] of plan) {
      const day = sameDay(f.name) ? first : next, p = day?.list.find((x) => x.code === f.code); if (!p || (f.like && !f.ratio)) return; // まだ買えていない
      const nav = f.like ? Math.round(p.nav * f.ratio) : p.nav;
      if (day.date > date) date = day.date;
      if (day.date >= f.from) parts.push({ fund: f.id, units: Math.trunc(yen * 10000 / nav), base: day.date >= anchor ? nav : f.base, nav, yen });
    }
    this.d.buys.push({ tx: id, date, parts });
  }

  // ---- 記録を入れる・まとめる ----
  add(rec, from) {
    const ev = EV[from];
    const r = { kind: 'out', merchant: '', src: '', dst: '', memo: '', ...rec };
    if (from !== 'manual' && isTsumitate(r)) Object.assign(r, { kind: 'move', dst: 'rakutensec', category: '' });
    // 速報メールには店名がないので、積立でもいったん支出で入る。あとから店名がわかったら(逆の順でも)同じ1件にする
    const nameless = (a, b) => a.kind === 'out' && !a.merchant && !a.fixed && a.src === 'card' && b.kind === 'move' && b.src === 'card' && b.dst === 'rakutensec' && a.date === b.date;
    if (isBuy(r)) this.d.priceAt = 0; // 新しい積立の値段をすぐ調べる
    const fits = (a, b) => !a || !b || a === b;
    const name = bare(r.merchant);
    // 返してもらった記録を先に入れてあったら、あとから明細に出た入金と同じ1件にする(収入にしない)
    if (r.kind === 'in' && from !== 'manual') {
      const b = this.d.tx.find((t) => t.back && t.kind === 'move' && !(t.ev & ev) && t.amount === r.amount && fits(t.dst, r.dst) && dayDiff(t.date, r.date) <= 5);
      if (b) { this.merge(b, r, ev); return { id: b.id, merged: true }; }
    }
    const clash = (t) => { const b = bare(t.merchant); return r.kind !== 'move' && name && b && !b.includes(name) && !name.includes(b); };
    // 自分で先にキャンセルにしてあったら、あとから明細に出たマイナスと同じ1件にする(明細に出るのは遅いことがある)
    if (isRefund(r) && from !== 'manual') {
      const mine = this.d.tx.find((t) => t.ev === EV.manual && t.amount === r.amount && isRefund(t) && fits(t.src, r.src) && dayDiff(t.date, r.date) <= 120 && !clash(t));
      if (mine) { this.merge(mine, r, ev); mine.date = r.date; return { id: mine.id, merged: true }; }
    }
    // 同じ所からの記録をまだ持っていない、同じ金額・合う口座の取引を探す
    const near = this.d.tx.filter((t) => !t.gap && t.amount === r.amount && (t.kind === r.kind || nameless(t, r) || nameless(r, t)) && !(t.ev & ev) && dayDiff(t.date, r.date) <= 5 && fits(t.src, r.src) && fits(t.dst, r.dst));
    // 毎月の支払いは、口座と金額が同じなら日付や名前が少しちがっても同じ支払い
    const recHit = near.find((t) => (t.ev | ev) & EV.rec && r.src && t.src === r.src);
    const same = near.filter((t) => t.date === r.date && !clash(t));
    const hit = recHit || same.find((t) => name && bare(t.merchant) === name) || same[0];
    if (hit) { this.merge(hit, r, ev); return { id: hit.id, merged: true }; }
    // 返してもらった記録と、だいたい同じ額の入金 → 聞く
    const paid = r.kind === 'in' && from !== 'manual' && r.category !== this.d.salary && this.d.tx.filter((t) => t.back && t.ev === EV.manual && fits(t.dst, r.dst) && dayDiff(t.date, r.date) <= 14 && Math.abs(t.amount - r.amount) <= about(t.amount)).sort((a, b) => Math.abs(a.amount - r.amount) - Math.abs(b.amount - r.amount))[0];
    // 日付がずれている、または店名が違う → 勝手にまとめず聞く
    const suspect = paid || near.filter((t) => dayDiff(t.date, r.date) <= 3).sort((a, b) => dayDiff(a.date, r.date) - dayDiff(b.date, r.date))[0];
    const category = r.kind === 'move' ? '' : r.kind === 'in' ? (from === 'manual' ? r.category : this.incomeOf(r)) : r.category || this.classify(r.merchant);
    const id = this.d.nextTx++;
    this.d.tx.push({ id, kind: r.kind, date: r.date, amount: r.amount, merchant: r.merchant, category, fixed: r.category ? 1 : 0, src: r.src, dst: r.dst, memo: r.memo, ev, maybe_same: suspect?.id ?? null, ...(r.lent && { lent: r.lent, who: r.who }) });
    return { id, merged: false };
  }
  merge(t, r, ev) {
    if (r.kind === 'move') t.kind = 'move'; // 店名のない速報が、積立だとわかった
    const recSide = t.ev & EV.rec;
    const merchant = recSide ? t.merchant : r.merchant || t.merchant;
    const category = t.kind === 'move' ? '' : t.fixed ? t.category : (r.category && t.kind === 'in' ? this.incomeOf(r) : r.category) || (t.kind === 'out' ? this.classify(merchant) : t.category);
    Object.assign(t, { merchant, category, fixed: t.fixed || r.category ? 1 : 0, date: recSide && ev & STATEMENT ? r.date : t.date,
      src: t.src || r.src, dst: t.dst || r.dst, memo: t.memo || r.memo, ev: t.ev | ev });
    if (r.lent && !t.lent && t.kind === 'out') Object.assign(t, { lent: r.lent, who: r.who });
  }
  // 1ファイル(1通)をまとめて入れる。途中で失敗したら全部なかったことにする。
  importRecords({ kind, records, balance, holdings, trades, date }) {
    this.autos = 0;
    return this.transaction(() => {
      const count = new Map(), out = { added: 0, merged: 0, skipped: 0 }, accs = this.d.accounts;
      for (const raw of records) {
        const { externalId, srcName, dstName, ...r } = raw;
        if (kind === 'old') { // 前の家計簿からの引っこし
          const find = (n) => accs.find((a) => C.norm(a.name) === C.norm(n))?.id || (n === 'クレジットカード' ? 'card' : '');
          r.src = find(srcName); r.dst = find(dstName);
          if (r.kind === 'out' && r.category) { r.category = C.renew(r.category); if (!this.hasCat(r.category)) { r.category = r.category.replaceAll('/', '・'); if (!this.hasCat(r.category)) this.addCategory(r.category); } }
        }
        const base = externalId ? `id|${externalId}` : [r.kind || 'out', r.date, r.amount, C.norm(r.merchant)].join('|');
        const n = (count.get(base) || 0) + 1;
        count.set(base, n);
        if (!this.firstTime(`${kind}|${base}|${n}`)) { out.skipped++; continue; }
        out[this.add(r, kind).merged ? 'merged' : 'added']++;
      }
      if (trades) { const a = accs.find((x) => x.id === 'rakutensec'); if (a.an_date === null || date >= a.an_date) this.setTrades(trades, date); else out.stale = true; }
      if (balance) {
        const a = accs.find((x) => x.id === balance.account);
        if (a && (a.an_date === null || balance.date >= a.an_date)) { if (holdings) this.setHoldings(holdings, balance.date); Object.assign(a, { an_amount: balance.amount, an_date: balance.date, an_id: Number.MAX_SAFE_INTEGER, ...('gain' in balance && { gain: balance.gain }) }); delete a.an_from; for (const t of this.d.tx) if (t.extra) delete t.extra[a.id]; }
        else out.stale = true; // もっと新しい残高が入っている
      }
      this.checkDay();
      return out;
    });
  }

  check(b) {
    const kind = b.kind || 'out', ids = ['', ...this.d.accounts.map((a) => a.id)];
    must(['out', 'in', 'move'].includes(kind), '種類を選んでね');
    must(money(b.amount) && b.amount !== 0 && (b.amount > 0 || (kind !== 'in' && b.id)), '金額は1以上の整数で入れてね');
    must(validDate(b.date), '日付がおかしいよ');
    const src = kind === 'in' ? '' : b.src || '', dst = kind === 'out' ? '' : b.dst || '';
    must(ids.includes(src) && ids.includes(dst), '口座が見つからないよ');
    must(kind !== 'move' || src !== dst, '移動元と移動先に別の口座を選んでね');
    const category = kind === 'move' ? '' : b.category;
    must(kind === 'move' || (kind === 'in' ? this.d.income.includes(category) : this.hasCat(category)), '分類を選んでね');
    const lent = kind === 'out' && b.amount > 0 ? b.lent || 0 : 0;
    must(money(lent) && lent >= 0, '返してもらう金額は0以上の整数で入れてね'); must(!lent || lent <= b.amount, '返してもらう金額が、払った金額より多いよ');
    return { kind, amount: b.amount, date: b.date, src, dst, category, merchant: text(b.merchant), memo: text(b.memo, 200), lent, who: lent ? text(b.who, 50) : '' };
  }
  addManual(b) {
    const r = this.check({ ...b, id: undefined, date: b.date || ymd(new Date()) });
    const x = this.add(r, 'manual'); if (r.kind === 'out') this.learn(r.merchant, r.category); else if (r.kind === 'in' && r.category !== REST) this.learnIn(r.merchant, r.category);
    this.joinMoves(); this.findBacks(); this.pair(); return x;
  }
  update(b) {
    const t = this.get(b.id), r = this.check({ ...b, lent: b.lent ?? t.lent, who: b.who ?? t.who }), changed = r.category !== t.category || r.merchant !== t.merchant, was = t.kind === 'in' && r.category !== t.category ? t.category : null;
    if (r.amount !== t.amount || r.date !== t.date || r.kind !== t.kind || r.src !== t.src || r.dst !== t.dst) { this.d.buys = this.d.buys.filter((x) => x.tx !== t.id); this.d.priceAt = 0; }
    must(r.lent >= this.gotBack(t.id), 'もう返してもらった分より少なくはできないよ');
    if (t.gap && ['kind', 'amount', 'date', 'src', 'dst', 'merchant'].some((k) => r[k] !== t[k])) delete t.gap; // 中身がわかって直したら、ふつうの記録にする
    Object.assign(t, r, { fixed: 1 }); if (!r.lent) { delete t.lent; delete t.who; } if (t.back && (r.kind !== 'move' || r.src)) delete t.back;
    if (r.kind === 'out' && changed && !t.gap) this.learn(r.merchant, r.category); if (r.kind === 'in' && was !== null && !t.gap) this.learnIn(r.merchant, r.category, was);
    const s = this.d.spots.find((x) => x.tx === t.id); // 書き込んだ買い物の記録を直したら、約定日も計算し直す
    if (s && (r.kind !== 'move' || r.dst !== 'rakutensec' || r.amount <= 0)) this.dropSpot(s);
    else if (s && (s.yen !== r.amount || s.date !== r.date || s.src !== r.src)) { Object.assign(s, { yen: r.amount, date: r.date, src: r.src }); this.d.buys = this.d.buys.filter((b) => b.tx !== `s${s.id}`); this.d.priceAt = 0; }
    this.joinMoves(); this.findBacks(); this.pair();
  }
  // キャンセルになった買い物の、逆の記録を足す。元の記録は残す
  cancel({ id }, now = new Date()) {
    const t = this.get(id), left = t.amount - (this.refunds.get(id) || 0), today = ymd(now);
    must(t.kind === 'out' || isBuy(t), 'キャンセルにできるのは支出だけだよ');
    must(t.amount > 0, 'これはキャンセルの記録だよ'); must(!t.gap, 'これはキャンセルにできないよ');
    must(left > 0, 'もうキャンセルになってるよ');
    this.d.tx.push({ id: this.d.nextTx++, kind: t.kind, date: today > t.date ? today : t.date, amount: -left, merchant: t.merchant, category: t.category, fixed: 0, src: t.src, dst: t.dst, memo: '', ev: EV.manual, maybe_same: null, cancels: id });
    this.d.priceAt = 0; this.pair();
  }
  // キャンセルと元の買い物をひもづけて、分類をそろえる
  pair() {
    const ids = new Map(this.d.tx.map((t) => [t.id, t])), used = this.refunds = new Map();
    const link = (r, o) => { r.cancels = o.id; used.set(o.id, (used.get(o.id) || 0) - r.amount); };
    const list = this.d.tx.filter(isRefund), left = (o) => o.amount - (used.get(o.id) || 0);
    for (const t of this.d.tx) if (t.cancels && !isRefund(t)) t.cancels = null;
    for (const r of list) { const o = ids.get(r.cancels); r.cancels = null; if (o && o.amount > 0 && o.kind !== 'in' && left(o) >= -r.amount) link(r, o); }
    for (const r of list) {
      if (!r.cancels) {
        const can = this.d.tx.filter((o) => o.amount > 0 && o.kind === r.kind && o.src === r.src && o.dst === r.dst && o.date <= r.date && dayDiff(o.date, r.date) <= 180 && left(o) >= -r.amount);
        const n = bare(r.merchant), exact = (o) => left(o) === -r.amount;
        const named = n ? can.filter((o) => bare(o.merchant) === n || C.shopKey(o.merchant) === C.shopKey(r.merchant)) : [];
        const blank = can.filter((o) => exact(o) && (!n || !bare(o.merchant))); // 店名がないときは、同じ金額が1つだけのときだけ
        const o = named.sort((a, b) => exact(b) - exact(a) || (a.date < b.date ? 1 : -1))[0] || (blank.length === 1 ? blank[0] : null);
        if (o) { link(r, o); if (this.d.buys.some((b) => b.tx === r.id)) { this.d.buys = this.d.buys.filter((b) => b.tx !== r.id); this.d.priceAt = 0; } }
      }
      const o = ids.get(r.cancels); if (!o) continue;
      if (!r.merchant) r.merchant = o.merchant;
      if (!r.fixed) { if (isBuy(o) && !isBuy(r)) Object.assign(r, { kind: 'move', src: o.src, dst: o.dst }); if (r.kind === o.kind) r.category = o.category; }
    }
    this.gaps();
  }
  setCategory({ id, category }) { this.update({ ...this.get(id), category }); }
  // 直した分類を覚えて、手で直していない同じ店にも使う
  learn(name, category) {
    const key = C.shopKey(name);
    if (!key || category === '未分類' || this.classify(name) === category) return;
    this.forget({ merchant: key }); this.d.rules.push({ merchant: key, name, category });
    for (const o of this.d.tx) if (!o.fixed && o.kind === 'out' && C.shopKey(o.merchant) === key) o.category = category;
  }
  get(id) { const t = this.d.tx.find((x) => x.id === id); must(t, 'その記録は見つからないよ'); return t; }
  remove({ id }) {
    this.get(id);
    const gone = new Set([id, ...this.d.tx.filter((t) => t.feeOf === id || (t.cancels === id && t.ev === EV.manual)).map((t) => t.id)]); // 自分で足したキャンセルも一緒に消す
    for (const s of this.d.spots.filter((x) => gone.has(x.tx))) this.dropSpot(s);
    this.d.tx = this.d.tx.filter((t) => !gone.has(t.id)); this.d.buys = this.d.buys.filter((b) => !gone.has(b.tx));
    for (const t of this.d.tx) { if (gone.has(t.maybe_same)) t.maybe_same = null; if (gone.has(t.back)) delete t.back; } // 返ってきたお金の記録は残す(残高がずれないように)
    this.pair();
  }
  resolveSame({ id, same }) {
    const t = this.get(id);
    must(t.maybe_same, 'もう答えてあるよ');
    if (same !== true) { (t.apart ??= []).push(t.maybe_same); t.maybe_same = null; return; }
    const o = this.get(t.maybe_same);
    if (o.back && t.kind === 'in') { o.met = 1; const b = this.get(o.back), d = t.amount - o.amount, done = !this.owed(b); o.amount = t.amount; if (done && b.lent) this.settleLent(b, d); }
    // 日付と店名は、明細 → 確定メール → 速報 → 手入力 の順に信じる
    const rank = (x) => (x.ev & STATEMENT ? 3 : x.ev & EV.final ? 2 : x.ev & EV.flash ? 1 : 0);
    const [main, sub] = rank(t) >= rank(o) ? [t, o] : [o, t];
    const merchant = main.merchant || sub.merchant, fx = o.fixed ? o : t.fixed ? t : null;
    const category = t.kind === 'move' ? '' : fx ? fx.category : t.kind === 'out' ? this.classify(merchant) : main.category;
    Object.assign(o, { date: main.date, merchant, category, fixed: fx ? 1 : 0, src: main.src || sub.src, dst: main.dst || sub.dst, memo: o.memo || t.memo, ev: t.ev | o.ev });
    for (const x of this.d.tx) { if (x.maybe_same === id) x.maybe_same = o.id; if (x.cancels === id) x.cancels = o.id; if (x.back === id) x.back = o.id; }
    if (t.lent && !o.lent && o.kind === 'out') Object.assign(o, { lent: t.lent, who: t.who });
    for (const s of this.d.spots) if (s.tx === id) s.tx = o.id;
    if (o.maybe_same === o.id) o.maybe_same = null;
    this.d.tx = this.d.tx.filter((x) => x.id !== id); this.d.buys = this.d.buys.filter((b) => b.tx !== id && b.tx !== o.id);
    this.pair();
  }

  // ---- 割り勘・立て替え ----
  // lent=返してもらう額、who=だれから。返ってきたお金は、back に元の買い物の番号を入れた振替にして、収入に数えない
  gotBack(id) { return total(this.d.tx.filter((t) => t.back === id)); }
  owed(t) { return t.lent ? Math.max(0, t.lent - Math.round(t.lent * (this.refunds.get(t.id) || 0) / t.amount) - this.gotBack(t.id)) : 0; }
  // 明細(CSV)の入金が、割り勘で返ってきた分とぴったり同じ額なら、聞かずに返ってきた分にする(収入に数えない)。違ったら unBack で戻せる。
  // 分類を選んである収入は、本人が決めたものなのでさわらない
  autoBacks() {
    const d = this.d, asked = new Set(d.tx.map((t) => t.maybe_same).filter(Boolean)), by = new Map(d.tx.map((t) => [t.id, t]));
    let free = d.tx.filter((x) => x.kind === 'in' && x.ev & STATEMENT && x.dst && (x.category === REST || (!x.fixed && x.category !== d.salary)) && !asked.has(x.id)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
    if (!free.length) return;
    this.pair(); // 返金の分を先に計算しておく
    const no = (x, id) => (x.apart || []).includes(id), named = (x, o) => (o.who && C.norm(x.merchant).includes(C.norm(o.who)) ? 0 : 1), take = (l) => { free = free.filter((x) => !l.includes(x)); this.autos = (this.autos || 0) + l.length; };
    const give = (l, o) => { for (const x of l) Object.assign(x, { kind: 'move', category: '', src: '', back: o.id, met: 1 }); take(l); };
    // 1. 手で「返してもらった」を入れてあるもの。口座は明細のほうに直る
    for (const b of d.tx.filter((t) => t.back && t.ev === EV.manual && !t.met)) {
      const o = by.get(b.back); if (!o || this.owed(o) >= b.amount) continue; // まだ同じ額が残っていたら、別の人の分かもしれないので置きかえない
      const x = free.filter((y) => y.amount === b.amount && y.date >= o.date && (y.date <= b.date || dayDiff(y.date, b.date) <= NEAR) && (!y.maybe_same || y.maybe_same === b.id) && !no(y, b.id) && !no(b, y.id) && !no(y, o.id))
        .sort((p, q) => named(p, o) - named(q, o) || (p.dst === b.dst ? 0 : 1) - (q.dst === b.dst ? 0 : 1) || dayDiff(p.date, b.date) - dayDiff(q.date, b.date))[0];
      if (!x) continue;
      for (const y of d.tx) if (y.maybe_same === b.id) y.maybe_same = null;
      take([x]); b.maybe_same = null; x.maybe_same = b.id; this.resolveSame({ id: x.id, same: true });
    }
    // 2. まだ返してもらっていない割り勘。残りと同じ額が1つか、残りを同じ額で割った分が人数分そろっているとき
    for (const o of d.tx.filter((t) => t.lent).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id))) {
      const left = this.owed(o); if (!left) continue;
      const can = free.filter((x) => !x.maybe_same && x.date >= o.date && dayDiff(x.date, o.date) <= LATE && !no(x, o.id)).sort((p, q) => named(p, o) - named(q, o));
      for (let n = 1; n <= 9; n++) {
        const l = can.filter((x) => x.amount * n === left).slice(0, n); if (l.length < n) continue;
        give(l, o); break;
      }
      // 人数で割った1人分とぴったり同じ額。1人だけPayPay、ほかは現金、でもわかる(端数は自分がもつので、自分の分は1人分より少し多いことがある)
      for (const x of can) {
        const n = o.lent / x.amount, rest = o.amount - o.lent - x.amount;
        if (free.includes(x) && Number.isInteger(n) && n > 1 && rest >= 0 && rest <= n && x.amount <= this.owed(o)) give([x], o);
      }
    }
  }
  // 自動で(または選んで)返ってきた分にした明細の入金を、ふつうの収入に戻す。その割り勘とは、もう自動で合わせない
  unBack({ id }) {
    const t = this.get(id); must(t.back && t.ev & STATEMENT, 'この記録は戻せないよ');
    (t.apart ??= []).push(t.back); Object.assign(t, { kind: 'in', category: this.incomeOf({ merchant: t.merchant }), src: '' }); delete t.back; delete t.met; this.findBacks();
  }
  // 手で入れた「返ってきた分」と、だいたい同じ額の収入が両方あるか、前の記録もさかのぼって探す。勝手にまとめず聞く。
  // 口座は見ない(手で入れたときに、ちがう口座のままのことがあるから)
  findBacks() {
    const d = this.d; this.autoBacks();
    for (const x of d.tx) if (x.maybe_same && x.kind === 'in') { const b = d.tx.find((t) => t.id === x.maybe_same); if (b?.back && dayDiff(x.date, b.date) > NEAR) x.maybe_same = null; } // 前に聞いていた、離れすぎた分
    const asked = new Set(d.tx.map((t) => t.maybe_same).filter(Boolean)), pairs = [];
    for (const b of d.tx) {
      const o = b.back && b.ev === EV.manual && !b.met && !b.maybe_same && !asked.has(b.id) && d.tx.find((t) => t.id === b.back); if (!o) continue;
      for (const x of d.tx) if (x.kind === 'in' && !x.gap && !x.maybe_same && !asked.has(x.id) && x.category !== d.salary && x.date >= o.date && dayDiff(x.date, b.date) <= NEAR && Math.abs(x.amount - b.amount) <= about(b.amount)
        && !(x.apart || []).includes(b.id) && !(b.apart || []).includes(x.id)) pairs.push([Math.abs(x.amount - b.amount), dayDiff(x.date, b.date), x, b]);
    }
    const used = new Set();
    for (const [, , x, b] of pairs.sort((p, q) => p[0] - q[0] || p[1] - q[1])) if (!used.has(x) && !used.has(b)) { x.maybe_same = b.id; used.add(x).add(b); }
  }
  // 返してもらった分かもしれない、もう入っている収入。買い物の日よりあとの、給料ではないもの
  gotNear(t) { return this.sorted().filter((x) => x.kind === 'in' && x.date >= t.date && x.category !== this.d.salary && x.amount <= this.owed(t) + about(this.owed(t))).slice(0, 50).map((x) => ({ id: x.id, date: x.date, merchant: x.merchant, amount: x.amount, dst: x.dst })); }
  // use=もう入っている収入を、返ってきたお金にするときの番号。0なら別のお金として足す
  repay({ id, amount, dst, date, use }, now = new Date()) {
    const t = this.get(id), left = this.owed(t), day = date || ymd(now);
    must(left > 0, 'もう全部返してもらってるよ');
    must(money(amount) && amount > 0, '金額は1以上の整数で入れてね'); must(amount <= left, `返してもらう残りは${left.toLocaleString('ja-JP')}円だよ`);
    must(validDate(day), '日付がおかしいよ'); must(this.d.accounts.some((a) => a.id === dst && !['card', 'invest'].includes(a.type)), '入った口座を選んでね');
    if (use) {
      const x = this.get(use); must(x.kind === 'in', 'その記録は使えないよ');
      Object.assign(x, { kind: 'move', category: '', src: '', back: id, maybe_same: null, met: 1 }); if (amount === left) this.settleLent(t, x.amount - left); return { matched: true };
    }
    // 明細から先に「収入」で入っていたら、それを返ってきたお金に直す
    const same = use === 0 ? null : this.d.tx.filter((x) => x.kind === 'in' && x.ev & STATEMENT && x.dst === dst && x.amount === amount && x.date >= t.date && dayDiff(x.date, day) <= 14).sort((a, b) => dayDiff(a.date, day) - dayDiff(b.date, day))[0];
    if (same) { Object.assign(same, { kind: 'move', category: '', src: '', back: id }); return { matched: true }; }
    this.d.tx.push({ id: this.d.nextTx++, kind: 'move', date: day, amount, merchant: `${t.who || t.merchant || '立て替え'}から返ってきた分`, category: '', fixed: 1, src: '', dst, memo: '', ev: EV.manual, maybe_same: null, back: id,
      ...(use === 0 && { apart: this.gotNear(t).filter((x) => Math.abs(x.amount - amount) <= about(amount)).map((x) => x.id) }) }); // 「別のお金」と答えたものは、もう聞かない
    this.findBacks(); return { matched: false };
  }
  // 本人が「同じお金」と選べる相手。収入なら、立て替えた買い物と手で入れた「返ってきた分」。「返ってきた分」なら、収入。日付が離れていても出す
  backMatches({ id }) {
    const t = this.get(Number(id)), d = this.d, gap = (x) => Math.abs(x.amount - t.amount), out = [];
    const fits = (x, b) => { const o = d.tx.find((y) => y.id === b.back); return Boolean(o) && x.kind === 'in' && x.date >= o.date && (o.lent || 0) + x.amount - b.amount <= o.amount; };
    const free = (b) => b.back && b.ev === EV.manual && !b.met;
    if (t.kind === 'in') {
      for (const o of d.tx) { const left = this.owed(o); if (left > 0 && o.date <= t.date && t.amount <= left + about(left)) out.push({ id: o.id, type: 'lent', date: o.date, name: o.merchant, who: o.who || '', amount: left }); }
      for (const b of d.tx) if (free(b) && fits(t, b)) out.push({ id: b.id, type: 'back', date: b.date, name: b.merchant, who: '', amount: b.amount });
    } else if (free(t)) for (const x of d.tx) if (x.category !== d.salary && fits(x, t)) out.push({ id: x.id, type: 'in', date: x.date, name: x.merchant, who: '', amount: x.amount });
    return out.sort((a, b) => gap(a) - gap(b) || dayDiff(a.date, t.date) - dayDiff(b.date, t.date)).slice(0, 50);
  }
  linkBack({ id, to }) {
    const m = this.backMatches({ id }).find((x) => x.id === to); must(m, '同じものを選んでね');
    if (m.type === 'lent') { const x = this.get(id), left = this.owed(this.get(to)); return this.repay({ id: to, amount: left - x.amount <= about(left) ? left : x.amount, dst: x.dst || 'cash', date: x.date, use: id }); }
    const [x, b] = m.type === 'in' ? [this.get(to), this.get(id)] : [this.get(id), this.get(to)];
    for (const y of this.d.tx) if (y.maybe_same === b.id || y.maybe_same === x.id) y.maybe_same = null;
    b.maybe_same = null; x.maybe_same = b.id; this.resolveSame({ id: x.id, same: true });
  }
  // 全部返ってきたけど、額が少しちがったとき。立て替えた額を、本当に返ってきた額に合わせる
  settleLent(t, diff) { t.lent = Math.min(t.amount, t.lent + diff); if (t.lent <= 0) { delete t.lent; delete t.who; } }
  // もう返ってこない分は、自分の支出にする
  giveUp({ id }) { const t = this.get(id), left = this.owed(t); must(left > 0, '返してもらう分はもうないよ'); t.lent -= left; if (!t.lent) { delete t.lent; delete t.who; } }

  // ---- 毎月の支払い ----
  saveRec(b, now = new Date()) {
    const name = text(b.name, 50);
    must(name, '内容を入れてね');
    must(money(b.amount) && b.amount > 0, '金額は1以上の整数で入れてね');
    must(this.hasCat(b.category), '分類を選んでね');
    must(b.src === '' || this.d.accounts.some((a) => a.id === b.src), '口座が見つからないよ');
    must(Number.isInteger(b.day) && b.day >= 1 && b.day <= 31, '日にちを選んでね');
    const v = { name, amount: b.amount, category: b.category, src: b.src, day: b.day };
    if (b.id) { const r = this.d.recs.find((x) => x.id === b.id); must(r, '見つからないよ'); Object.assign(r, v); }
    else this.d.recs.push({ id: this.d.nextRec++, ...v, from_month: ymd(new Date(now.getFullYear(), now.getMonth() + (b.nextMonth ? 1 : 0), 1)).slice(0, 7) });
    this.runDue(now);
  }
  deleteRec({ id }) { this.d.recs = this.d.recs.filter((r) => r.id !== id); }
  runDue(now = new Date()) {
    const today = ymd(now); let n = 0;
    for (const r of this.d.recs) {
      let [y, m] = r.from_month.split('-').map(Number);
      for (; ; m === 12 ? (y++, m = 1) : m++) {
        const date = `${y}-${pad(m)}-${pad(Math.min(r.day, new Date(y, m, 0).getDate()))}`; // 31日がない月は月末
        if (date > today) break;
        if (!this.firstTime(`rec|${r.id}|${y}-${pad(m)}`)) continue;
        this.add({ date, amount: r.amount, merchant: r.name, category: r.category, src: r.src }, 'rec'); n++;
      }
    }
    if (n) this.gaps();
    return n;
  }

  // ---- 見る ----
  view(t) {
    const status = t.ev & STATEMENT ? '明細で確認ずみ' : t.ev & EV.final ? '確定メール' : t.ev & EV.flash ? '速報' : t.ev & EV.rec ? '毎月の支払い' : t.ev & EV.old ? '前の家計簿' : t.ev & EV.gap ? '残高のずれ' : '手入力';
    const o = t.maybe_same && this.d.tx.find((x) => x.id === t.maybe_same);
    return { id: t.id, kind: t.kind, date: t.date, amount: t.amount, merchant: t.merchant, category: t.category, src: t.src, dst: t.dst, memo: t.memo, status,
      cancel: isRefund(t) ? 'refund' : !this.refunds.get(t.id) ? '' : this.refunds.get(t.id) < t.amount ? 'part' : 'all', canCancel: t.amount > 0 && !t.gap && (t.kind === 'out' || isBuy(t)) && (this.refunds.get(t.id) || 0) < t.amount,
      maybeSame: o ? { date: o.date, merchant: o.merchant, amount: o.amount } : null, own: this.own(t), lent: t.lent || 0, who: t.who || '', owed: this.owed(t), back: Boolean(t.back), from: (t.back && this.d.tx.find((x) => x.id === t.back)?.src) || '', canLink: Boolean(t.back) && t.ev === EV.manual && !t.met, canUnback: Boolean(t.back && t.ev & STATEMENT), gots: t.lent ? this.d.tx.filter((x) => x.back === t.id).map((x) => this.view(x)) : [], joined: t.parts?.length || 0 };
  }
  own(t) { const o = t.cancels ? this.d.tx.find((x) => x.id === t.cancels) : null; return own({ get: () => o })(t); }
  sorted() { return [...this.d.tx].sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1)); }
  // noBill: カードの引き落とし(銀行→カード)と、割り勘で返ってきた分を出さない(返ってきた分は、検索したときは出す)。使った分はもう出ているため。「振替」でしぼったときは出す
  search({ q = '', category = '', month = '', noBill = '', kind = '', day = '' }) { // kind: out=支出だけ / in=収入だけ。day: その日だけ
    must(!month || validMonth(month), '月がおかしいよ');
    const k = C.norm(q);
    const l = this.sorted().filter((t) => !(noBill && category !== '@move' && t.kind === 'move' && (this.isCard(t.dst) || (t.back && !k))) && (k ? C.norm(t.merchant + t.memo + (t.who || '')).includes(k) : !month || t.date.startsWith(month))
      && (!day || t.date === day) && (!kind || t.kind === kind) && (!category || (kind === 'in' ? t.category === category : category === '@in' ? t.kind === 'in' : category === '@move' ? t.kind === 'move' : t.kind === 'out' && (category.endsWith('/') ? t.category === category.slice(0, -1) : t.category === category || C.big(t.category) === category))));
    return { count: l.length, items: l.slice(0, 300).map((t) => this.view(t)) };
  }
  isCard(id) { return this.d.accounts.some((a) => a.id === id && a.type === 'card'); }
  setPayBank({ card, id }) { must(this.isCard(card) && this.d.accounts.some((a) => a.id === id && a.type === 'bank'), '口座が見つからないよ'); this.d.payBank[card] = id; }
  // カードの引き落とし口座。選んでなければ、初めの値→前に引き落とされた口座→残高を入れた銀行、の順に予想する
  payBank(card) {
    const banks = this.d.accounts.filter((a) => a.type === 'bank');
    const last = this.sorted().find((t) => t.kind === 'move' && t.dst === card && banks.some((a) => a.id === t.src));
    return banks.find((a) => a.id === (this.d.payBank[card] || PAY_BANK[card])) || banks.find((a) => a.id === last?.src) || banks.find((a) => a.an_amount !== null) || banks[0];
  }
  // そのカードで使って、まだ銀行の残高から引かれていない分を、引き落としの日ごとに。
  // 銀行の残高が引き落としの日より前のままなら、日がすぎてもまだ引かれていない分として数える(全体の資産がずれないように)
  cardUse(card, now = new Date()) {
    const today = ymd(now), bank = this.payBank(card), asOf = bank && bank.an_amount !== null ? bank.an_date : today, bills = new Map();
    const debits = this.d.tx.filter((t) => t.kind === 'move' && t.dst === card && t.amount > 0 && t.date <= today).map((t) => t.date);
    for (const t of this.sorted()) {
      if ((t.kind === 'in' ? t.dst : t.src) !== card || t.date > today) continue;
      const date = debitDate(t.date);
      if (date <= asOf || debits.some((d) => d >= date && d < debitDate(date))) continue; // もう引き落とされた
      const b = bills.get(date) || bills.set(date, { date, late: date <= today, total: 0, items: [] }).get(date);
      b.total += t.kind === 'in' ? -t.amount : t.amount; b.items.push(t);
    }
    const list = [...bills.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
    return { total: total(list.map((b) => ({ amount: b.total }))), bank: bank?.id || '', bills: list };
  }
  card({ id }, now = new Date()) { must(this.isCard(id), 'そのカードは見つからないよ'); const c = this.cardUse(id, now); return { ...c, bills: c.bills.map((b) => ({ ...b, items: b.items.map((t) => this.view(t)) })) }; }
  // 口座の入出金。delta=その口座が増えた額(減ったらマイナス)。証券のカード積立は、残高と同じく買った日で出す
  history({ account, limit = 50 }, now = new Date()) {
    const a = this.d.accounts.find((x) => x.id === account); must(a, 'その口座は見つからないよ');
    const today = ymd(now), all = [];
    for (const t of this.d.tx) {
      const delta = flow(t, account), plan = this.dayFor(a, t), date = plan > today ? t.date : plan; // plan: まだ買っていない積立は、払った日で出す
      // extra: 証券で残高に数えていない分。before=足していない / on=自分で足した / done=足したあとに残高を入れ直した
      if (delta && date <= today) all.push({ t, delta, day: date, plan: plan > today ? plan : '', extra: a.type === 'invest' && a.an_amount !== null && !this.counted(a, t, today) && !(isBuy(t) && this.d.lots.length) ? t.extra?.[account] || 'before' : '' });
    }
    all.sort((a, b) => (a.day === b.day ? b.t.id - a.t.id : a.day < b.day ? 1 : -1));
    const months = {};
    for (const x of all) { const m = months[x.day.slice(0, 7)] ??= { in: 0, out: 0 }; if (x.delta > 0) m.in += x.delta; else m.out -= x.delta; }
    return { count: all.length, months, items: all.slice(0, Number(limit)).map(({ t, delta, day, plan, extra }) => ({ ...this.view(t), delta, day, plan, extra })) };
  }
  // 口座のプラスマイナス。残高を入れていない楽天証券は、カード積立で買った分だけ
  gainOf(a, today) {
    if (a.id === 'rakutensec' && a.an_amount === null) return this.balance(a, today) !== null && this.d.buys.some((b) => b.parts.length) && this.d.funds.some((f) => f.nav) ? this.autoMove() : null;
    return a.gain == null ? null : a.gain + (a.id === 'rakutensec' ? this.fundMove() : 0);
  }
  // 証券のプラスマイナスの合計。払った額がぜんぶわかるときだけ cost も出す
  investOf(accounts) {
    const own = accounts.filter((a) => a.type === 'invest' && a.balance !== null), done = own.filter((a) => a.gain !== null); if (!own.length) return null;
    const gain = done.length ? done.reduce((n, a) => n + a.gain, 0) : null, fs = this.d.funds.filter((f) => !f.guess || this.unitsOf(f)).map((f) => this.fundGain(f)) /* まだ約定していないだけの投信はのぞく */, n = fs.reduce((m, f) => m + f.lots.length, 0);
    const whole = gain !== null && fs.length && fs.every((f) => f.gain !== null) && Math.abs(fs.reduce((m, f) => m + f.gain, 0) - gain) <= n + 1;
    return { gain, cost: whole ? fs.reduce((m, f) => m + f.cost, 0) : 0, some: done.length < own.length, count: n };
  }
  // 予測できなかったお店。お店ごとにまとめる(分類を選ぶと、同じお店の分は全部その分類になる)
  unknown() {
    const m = new Map();
    for (const t of this.sorted()) if (t.kind === 'out' && t.category === '未分類' && !t.fixed && C.shopKey(t.merchant)) {
      const k = C.shopKey(t.merchant), x = m.get(k) || m.set(k, { id: t.id, name: t.merchant, count: 0, total: 0 }).get(k); x.count++; x.total += t.amount; if (!x.from && this.moveTo('cash', t.src)) Object.assign(x, { bank: t.id, from: t.src });
    }
    return [...m.values()].sort((a, b) => b.count - a.count || b.total - a.total);
  }
  // 同じお店の今までの支出(全部の月)
  shop({ name = '' }) {
    const key = C.shopKey(name), mine = own(new Map(this.d.tx.map((t) => [t.id, t]))), l = key ? this.sorted().filter((t) => t.kind === 'out' && C.shopKey(t.merchant) === key) : [], months = {};
    for (const t of l) { const m = t.date.slice(0, 7); months[m] = (months[m] || 0) + mine(t); }
    return { count: l.length, total: l.reduce((n, t) => n + mine(t), 0), months, items: l.slice(0, 300).map((t) => this.view(t)) };
  }
  // いつもよりどれだけ多く(少なく)使っているか。ふだんの支出だけを見て、今までの月の平均 ÷ 日数 × 今の月の過ぎた日数と比べる。
  // 家賃や大きな買い物など(NOTDAILY と「毎月の支払い」)は、払う日や月で大きくずれるので入れない。比べる月がなければ null
  pace(month, today) {
    const mine = own(new Map(this.d.tx.map((t) => [t.id, t]))), bills = new Set(this.d.recs.map((r) => C.shopKey(r.name)).filter(Boolean));
    const l = this.d.tx.filter((t) => t.kind === 'out' && t.date <= today), start = l.reduce((m, t) => (t.date < m ? t.date : m), '9999'), [y, m] = month.split('-').map(Number);
    const daily = l.filter((t) => !(t.ev & EV.rec) && !bills.has(C.shopKey(t.merchant)) && !NOTDAILY.some((c) => t.category === c || t.category.startsWith(`${c}/`)));
    const sum = (mo) => daily.reduce((n, t) => (t.date.startsWith(mo) ? n + mine(t) : n), 0), size = (i) => new Date(y, m - i, 0).getDate();
    const count = Math.max(0, (y - Number(start.slice(0, 4))) * 12 + m - Number(start.slice(5, 7))); // 比べる月の数(start がなければ 0)
    const past = Array.from({ length: count }, (_, i) => i + 1).flatMap((i) => {
      const mo = ymd(new Date(y, m - 1 - i, 1)).slice(0, 7), days = start.startsWith(mo) ? size(i) - Number(start.slice(8)) + 1 : size(i); // 使い始めの月は、始めた日から数える
      return days >= 7 && daily.some((t) => t.date.startsWith(mo)) ? [{ sum: sum(mo), days }] : [];
    });
    if (!past.length || month > today.slice(0, 7)) return null;
    const usual = past.reduce((n, x) => n + x.sum, 0) / past.reduce((n, x) => n + x.days, 0);
    return Math.round(sum(month) - usual * (today.startsWith(month) ? Number(today.slice(8)) : size(0)));
  }
  summary(month, now = new Date()) {
    must(validMonth(month), '月がおかしいよ');
    const s = { ...this.d.settings }, today = ymd(now), current = today.slice(0, 7) === month;
    const ids = new Map(this.d.tx.map((t) => [t.id, t])), mine = own(ids), spend = (list) => list.reduce((n, t) => n + mine(t), 0);
    const sum = (kind, m, to = '31') => spend(this.d.tx.filter((t) => t.kind === kind && t.date >= `${m}-01` && t.date <= `${m}-${to}`));
    const by = {};
    for (const t of this.d.tx) if (t.kind === 'out' && t.date.startsWith(month)) { const c = C.big(t.category); by[c] = (by[c] || 0) + mine(t); }
    const spent = (by['食費'] || 0) - (s.includeEatingOut ? 0 : spend(this.d.tx.filter((t) => t.kind === 'out' && t.date.startsWith(month) && C.EATOUT.includes(t.category)))), remaining = s.foodBudget - spent;
    const [y, m] = month.split('-').map(Number);
    const daysLeft = current ? new Date(y, m, 0).getDate() - now.getDate() + 1 : 0;
    const back = (i) => ymd(new Date(y, m - 1 - i, 1)).slice(0, 7);
    const tally = (list, key) => { const by = new Map(); for (const t of list) { const k = key(t), c = by.get(k) || { name: k, total: 0, count: 0 }; c.total += mine(t); c.count++; by.set(k, c); } return [...by.values()].sort((a, b) => b.total - a.total); };
    // subs: 小カテゴリごと。「食費/」は小カテゴリを決めていない分
    const catsOf = (mo) => { const l = this.d.tx.filter((t) => t.kind === 'out' && t.date.startsWith(mo)); return tally(l, (t) => C.big(t.category)).map((c) => ({ ...c, subs: tally(l.filter((t) => C.big(t.category) === c.name), (t) => (t.category.includes('/') ? t.category : `${t.category}/`)) })); };
    const out = sum('out', month), income = sum('in', month);
    const accounts = this.d.accounts.map((a) => ({ id: a.id, name: a.name, type: a.type, date: a.an_date, gain: this.gainOf(a, today), balance: this.balance(a, today), auto: (a.id === 'rakutensec' || a.type === 'pay') && a.an_amount === null, builtin: ACCOUNTS.some((x) => x[0] === a.id) }));
    const known = accounts.filter((a) => a.type !== 'card' && a.balance !== null), hasSec = known.some((a) => a.id === 'rakutensec');
    // カードで払ったけど、まだ買っていない積立。楽天証券の残高にはもう入っている
    const wait = hasSec ? this.d.tx.filter((t) => isBuy(t) && t.date <= today && this.buyDate(t) > today) : [];
    const pending = total(wait) > 0 ? { amount: total(wait), date: wait.map((t) => this.buyDate(t)).sort()[0] } : null;
    // 全体の資産 = 口座の残高 − カードの使用分。残高を1つも入れていないうちは出さない
    const cards = this.d.accounts.filter((a) => a.type === 'card').map((a) => { const u = this.cardUse(a.id, now); return { id: a.id, name: a.name, total: u.total, next: u.bills[0]?.date || '', late: u.bills.some((b) => b.late) }; });
    return {
      month, today, settings: s, categories: this.categories(), subs: this.d.subs, uses: this.d.tx.reduce((o, t) => { if (t.category) o[t.category] = (o[t.category] || 0) + 1; return o; }, {}), moves: this.d.moves, movesUsed: [...this.d.tx, ...this.d.recs].some((t) => (t.category || '').split('/')[0] === '現金・カード'), fixedSubs: C.EATOUT, locked: C.LOCKED, income: this.d.income, restIncome: REST, near: NEAR, splits: this.d.tx.some((t) => t.lent || t.back),
      total: out, incomeTotal: income, net: income - out, pace: this.pace(month, today),
      days: this.d.tx.reduce((o, t) => { if (t.kind !== 'move' && t.date.startsWith(month)) (o[t.date] ??= { out: 0, in: 0 })[t.kind] += mine(t); return o; }, {}), // カレンダー用
      food: { spent, remaining, daysLeft, perDay: daysLeft ? Math.max(0, Math.floor(remaining / daysLeft)) : null },
      unsorted: by['未分類'] || 0, unknown: this.unknown(),
      byCategory: Object.entries(by).map(([name, v]) => ({ name, total: v })).sort((a, b) => b.total - a.total),
      months: [5, 4, 3, 2, 1, 0].map((i) => ({ month: back(i), total: sum('out', back(i)), cats: catsOf(back(i)) })),
      accounts, assets: known.some((a) => !a.auto) ? total(known.map((x) => ({ amount: x.balance }))) - cards.reduce((n, c) => n + c.total, 0) : null, cards, pending, buyDay: this.d.buyDay, day: this.day(), invest: this.investOf(accounts), tsumi: this.d.tsumi, tsumiList: TSUMI.map((x) => x.name), spotNames: this.spotNames(),
      spots: this.d.spots.map((s) => { const b = this.d.buys.find((x) => x.tx === `s${s.id}`); return { ...s, amount: s.yen, trade: this.spotDay(s), done: Boolean(b?.parts.length), inCsv: b ? !b.parts.length : !this.fundOf(s.name) }; }),
      planless: this.d.funds.length > 1 && this.d.tx.some((t) => isBuy(t) && this.buyDate(t) >= this.d.funds[0].from && !this.planOf(t)),
      funds: this.d.funds.map((f) => ({ ...this.fundGain(f), like: Boolean(f.like), guess: Boolean(f.guess), id: f.id, name: f.name, units: this.unitsOf(f), plan: f.plan, nav: f.nav, date: f.date, value: f.nav ? Math.round(this.unitsOf(f) * f.nav / 10000) : null })), fundDate: this.d.funds.reduce((m, f) => (f.date && f.date > m ? f.date : m), ''),
      recs: [...this.d.recs].sort((a, b) => a.day - b.day || a.id - b.id), inRules: this.d.inRules, rules: [...this.d.rules].sort((a, b) => (a.name < b.name ? -1 : 1)),
      lents: this.sorted().filter((t) => this.owed(t) > 0).map((t) => ({ ...this.view(t), near: this.gotNear(t) })),
      same: this.sorted().map((t) => this.view(t)).filter((t) => t.maybeSame),
    };
  }
}
module.exports = { SEC, CANCEL, Ledger, InputError, validDate, ymd };
};
M['importers'] = (module) => {
// CSVとメールから「日付・店名・金額」だけを取り出す。ほかの列はここで捨てる。
const { validDate, ymd, SEC, CANCEL } = require('./ledger');
const { join, bankOf } = require('./classify');

class FormatError extends Error {}

function decode(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch { return new TextDecoder('shift_jis').decode(buf); }
}

function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false, line = 1, start = 1; // line=ファイルの中の行(空の行も数える)
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\n' || (c === '\r' && text[i + 1] !== '\n')) line++;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') { i++; line++; }
      row.push(cell); cell = ''; if (row.some((x) => x.trim())) rows.push(Object.assign(row, { line: start })); row = []; start = line;
    } else cell += c;
  }
  if (quoted) throw new FormatError('CSVが途中で切れてるみたい');
  row.push(cell); if (row.some((x) => x.trim())) rows.push(Object.assign(row, { line: start }));
  return rows;
}

function toDate(s) {
  const m = String(s || '').normalize('NFKC').match(/(\d{4})\s*[\/\-年.]\s*(\d{1,2})\s*[\/\-月.]\s*(\d{1,2})/);
  if (!m) { const e = String(s || '').trim().match(/^(\d{4})(\d{2})(\d{2})$/); return e && validDate(e.slice(1).join('-')) ? e.slice(1).join('-') : null; }
  const d = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  return validDate(d) ? d : null;
}

function toYen(s) {
  const t = String(s || '').normalize('NFKC').replace(/[,\s円¥\\+]/g, '').replace(/^[△▲−]/, '-').replace(/\.0+$/, '');
  return /^-?\d+$/.test(t) ? Number(t) : null;
}

// 店名の欄にカード番号のような長い数字があったら消す
const cleanName = (s) => String(s || '').normalize('NFKC').replace(/(?:\d[ \-]?){12,19}/g, '').replace(/\s+/g, ' ').trim().slice(0, 100);

// 金額がプラスのまま、店名の頭か終わりに「キャンセル」と書いてあるもの(「キャンセル料」は本当の支払い)
const saysCancel = (s) => /^[【(\[]?(キャンセル|取り?消し?|返品|返金)(?!料|手数料|保険|待)|(キャンセル|取り?消し?|返品|返金)(分|処理)?[】)\]]?$/.test(s);

// 銀行の「内容」には相手の口座番号が入ることがあるので、6けた以上の数字も消す
const bankName = (s) => cleanName(s).replace(/\d{6,}/g, '').replace(/\s+/g, ' ').trim();

function readCsv(buf, name = '', now = new Date()) {
  const rows = parseCsv(decode(buf).replace(/^\uFEFF/, ''));
  const clean = (r) => r.map((x) => x.normalize('NFKC').replace(/\s/g, ''));
  const KINDS = [
    ['old', ['日付', '内容', '分類', '金額', '出どころ', '入り先'], readOld],
    ['paypay', ['取引日', '取引内容', '取引先', '出金金額', '入金金額'], readPayPay],
    ['yucho', ['取引日', '受入金額', '払出金額'], readBank],
    ['rakuten', ['取引日', '入出金(円)'], readBank],
    ['trades', ['約定日', 'ファンド名', '取引', '数量', '単価'], readTrades],
    ['invest', ['種別', '時価評価額[円]', '評価損益[円]'], readInvest],
    ['cardcsv', ['利用日', '利用店名', '利用金額'], readCard],
  ];
  for (let h = 0; h < Math.min(rows.length, 30); h++) {
    const head = clean(rows[h]);
    const col = (n) => head.findIndex((x) => x.startsWith(n));
    const k = KINDS.find(([, need]) => need.every((n) => col(n) >= 0));
    if (!k) continue;
    // 読めない行は飛ばして、あとで知らせる。中身を人に見せなくても形がわかるように、数字は9、文字は「字」にかえる
    const skipped = [], shape = (s) => String(s ?? '').trim().slice(0, 20).replace(/\d/g, '9').replace(/\p{L}/gu, '字') || '空';
    const bad = (i, cells) => {
      if (!cells) throw new FormatError(`${rows[h + 1 + i].line}行目の日付か金額が読めなかったよ`);
      skipped.push(`${rows[h + 1 + i].line}行目(${Object.entries(cells).map(([n, v]) => `${n}「${shape(v)}」`).join('、')})`);
    };
    const got = k[2](rows.slice(h + 1), col, bad, k[0], { above: Object.assign(rows.slice(0, h).map(clean), { head }), date: toDate(String(name).match(/_(\d{8})(?=[_.])/)?.[1]) || ymd(now) });
    if (skipped.length && !got.records.length && !got.trades) throw new FormatError(`日付か金額が読めなかったよ: ${skipped[0]}`);
    return { ...got, unread: skipped };
  }
  if (rows.slice(0, 30).some((r) => clean(r).some((x) => x.startsWith('時価評価額')))) throw new FormatError('楽天証券は、「保有商品一覧」の「すべて」で保存したCSVを入れてね');
  throw new FormatError('知らない形のCSVだよ(楽天カード、PayPay、楽天銀行、ゆうちょ銀行、楽天証券のCSVを入れてね)');
}

function readCard(body, col, bad) {
  const [d, n, a] = [col('利用日'), col('利用店名'), col('利用金額')], records = [];
  let back = false; // 「■ご利用キャンセルなど」の見出しより下は、プラスの金額でも返ってきた分
  body.forEach((r, i) => {
    const head = String(r[d] || '').normalize('NFKC').trim();
    if (!head) return; // 海外利用などの補足の行
    if (/^[■◆●【]/.test(head)) { back = CANCEL.test(head); return; }
    const rec = { date: toDate(r[d]), amount: toYen(r[a]), merchant: cleanName(r[n]), src: 'card' };
    if (!rec.date || rec.amount === null) return bad(i, { 日付: r[d], 金額: r[a] });
    if (rec.amount > 0 && (back || saysCancel(rec.merchant))) rec.amount = -rec.amount;
    if (rec.amount) records.push(rec);
  });
  return { kind: 'cardcsv', records };
}

function readPayPay(body, col, bad) {
  const c = { d: col('取引日'), out: col('出金金額'), in: col('入金金額'), what: col('取引内容'), who: col('取引先'), how: col('取引方法'), id: col('取引番号') };
  const records = [];
  body.forEach((r, i) => {
    const what = String(r[c.what] || '').trim(), date = toDate(r[c.d]);
    const out = toYen(r[c.out]), inn = toYen(r[c.in]), yen = out || inn;
    if (!date || (out === null && inn === null)) return bad(i, { 日付: r[c.d], 出金: r[c.out], 入金: r[c.in] });
    if (!yen || what.startsWith('ポイント')) return; // ポイントの獲得は数えない
    const how = String(r[c.how] || '').normalize('NFKC');
    // ポイントはおまけとして数えない。ポイントだけなら飛ばし、「PayPayポイント (100円), PayPay残高 (400円)」のように額があれば、その分を引く
    const pt = /PayPay\s*ポイント\s*(?:\(\s*([\d,]+)\s*円?\s*\))?/.exec(how), rest = pt ? how.replace(pt[0], '').replace(/[\s,、+\/]/g, '') : '';
    const net = !pt ? yen : !rest ? 0 : yen - (toYen(pt[1] || '0') || 0);
    if (net <= 0) return;
    const own = /PayPay\s*(カード|クレジット)/i.test(how) ? 'paypaycard' : /クレジット|VISA|Master|JCB|AMEX/i.test(how) ? 'card' : 'paypay';
    const name = cleanName(r[c.who]).replace(/^-$/, '') || what, bank = bankOf(name);
    if (/ポイント運用/.test(name)) return; // ポイントはおまけなので数えない
    let rec;
    if (what.includes('チャージ') && inn) rec = { kind: 'move', amount: net, src: bank || '', dst: 'paypay' };
    else if (out && (what.includes('出金') || (bank !== null && own === 'paypay'))) rec = { kind: 'move', amount: net, src: 'paypay', dst: bank || '' }; // 銀行に戻した分
    else if (out) rec = { kind: 'out', amount: net, src: own };
    else if (CANCEL.test(what)) rec = { kind: 'out', amount: -net, src: own }; // 返金は支出から引く
    else rec = { kind: 'in', amount: net, dst: 'paypay' };
    const id = String(r[c.id] || '').trim();
    if (id) rec.externalId = [id, what, yen].join('|'); // 照合用。保存するのはハッシュだけ
    records.push({ ...rec, date, merchant: name });
  });
  return { kind: 'paypay', records };
}

function readBank(body, col, bad, bank) {
  const yucho = bank === 'yucho';
  const c = yucho ? { d: col('取引日'), in: col('受入金額'), out: col('払出金額'), n: col('詳細1'), n2: col('詳細2'), b: col('現在') }
    : { d: col('取引日'), v: col('入出金(円)'), n: col('入出金内容'), n2: -1, b: col('取引後残高') };
  const records = [], bals = [];
  body.forEach((r, i) => {
    if (!String(r[c.d] || '').trim()) return;
    const date = toDate(r[c.d]), v = yucho ? (toYen(r[c.in]) || 0) - (toYen(r[c.out]) || 0) : toYen(r[c.v]);
    if (!date || v === null || (yucho && !v)) return bad(i, yucho ? { 日付: r[c.d], 受入: r[c.in], 払出: r[c.out] } : { 日付: r[c.d], 金額: r[c.v] });
    const left = c.b >= 0 ? toYen(r[c.b]) : null;
    if (left !== null) bals.push({ date, amount: left });
    if (!v) return;
    const merchant = bankName([r[c.n], c.n2 >= 0 ? r[c.n2] : ''].filter(Boolean).join(' ')), raw = merchant.toLowerCase().replace(/\s/g, ''), n = join(raw);
    const rec = { kind: v < 0 ? 'out' : 'in', date, amount: Math.abs(v), merchant, src: v < 0 ? bank : '', dst: v < 0 ? '' : bank, externalId: [bank, date, v, raw, left].join('|') }; // 照合用は前の版と同じ形のまま(変えると同じ明細が二重に入る)
    // 自分の口座どうしの移動は、支出や収入に数えない
    const other = /atm|現金|キャッシュカード/.test(n) ? 'cash' : /デビット/.test(n) ? '' : SEC.test(n) ? 'rakutensec' : /(paypay|ペイペイ)カ[ー-]ド/.test(n) ? 'paypaycard' : /paypay|ペイペイ/.test(n) ? 'paypay' : v < 0 && /(楽天|ラクテン)カ[ー-]ド/.test(n) ? 'card' : yucho && String(r[c.n]).normalize('NFKC').trim() === 'カード' ? 'cash' : ''; // ゆうちょの「カード」は、キャッシュカードでATMを使った分
    if (other) { rec.kind = 'move'; rec[v < 0 ? 'dst' : 'src'] = other; }
    else if (v > 0 && CANCEL.test(n)) Object.assign(rec, { kind: 'out', amount: -v, src: bank, dst: '' }); // 口座に返ってきた分は、収入ではなく支出から引く
    else if (v > 0 && /給与|給料|賞与|報酬|キユウヨ|キュウヨ/.test(merchant)) rec.category = '給与・報酬';
    records.push(rec);
  });
  // いちばん新しい日の、いちばん新しい行の残高(新しい順・古い順のどちらの明細でも)
  let balance = null;
  if (bals.length) {
    const top = bals.reduce((m, b) => (b.date > m ? b.date : m), ''), same = bals.filter((b) => b.date === top);
    balance = { ...(bals[0].date > bals.at(-1).date ? same[0] : same.at(-1)), account: bank };
  }
  return { kind: 'bank', records, balance };
}

// 楽天証券の保有商品一覧(すべて)。使うのは評価額とプラスマイナスの合計と、投信の名前・口数・値段だけ。株の銘柄や株数は捨てる
function readInvest(body, col, bad, _, { above, date }) {
  const num = (s) => { const t = String(s ?? '').normalize('NFKC').replace(/[,\s円¥+]/g, '').replace(/^[△▲−]/, '-'); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
  const [k, v, g] = [col('種別'), col('時価評価額[円]'), col('評価損益[円]')];
  const [n, u, p] = [col('銘柄'), col('保有数量'), col('現在値')], holdings = [];
  const nameAt = body.length ? [n, n + 1].find((i) => above.head[i] === '銘柄' || above.head[i] === '銘柄名') ?? n : n; // 「銘柄コード」の列とまちがえない
  let value = 0, gain = 0, items = 0, noGain = 0, cash = null;
  for (const [i, r] of body.entries()) {
    if (/^■/.test(r[0].trim()) || r.length <= Math.max(v, g)) break; // 表の終わり(このあとは為替など)
    if (!r[k].trim()) continue;
    const a = num(r[v]), b = num(r[g]);
    if (a === null) bad(i);
    value += a; items++; if (b === null) noGain++; else gain += b;
    const units = num(r[u]), nav = num(r[p]);
    if (r[k].includes('投資信託') && units > 0 && Number.isInteger(units) && nav > 0 && Math.abs(units * nav / 10000 - a) <= Math.max(2, a * 0.01)) holdings.push({ name: cleanName(r[nameAt]), units, nav }); // 口数×値段が評価額と合うものだけ
  }
  if (!items) throw new FormatError('楽天証券のCSVに、持っている商品が見つからなかったよ');
  // 上の合計の表に預り金があれば足す
  const c = above.map((r) => r.findIndex((x) => x.startsWith('時価評価額'))).find((x) => x >= 0);
  if (c !== undefined) for (const r of above) if (/^(外貨)?預り金/.test(r[0])) { const n = num(r[c]); if (n !== null) cash = (cash ?? 0) + n; }
  return { kind: 'invest', records: [], balance: { account: 'rakutensec', date, amount: Math.round(value + (cash ?? 0)), gain: noGain ? null : Math.round(gain) }, cash: cash !== null, noGain, holdings };
}

// 楽天証券の投資信託の取引履歴。約定日・投信の名前・口数・値段だけを使う。外貨建てやMRFは入れない
function readTrades(body, col, bad, _, { date }) {
  const num = (s) => { const t = String(s ?? '').normalize('NFKC').replace(/[,\s円¥口]/g, ''); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
  const [d, n, w, h, u, p, y, c] = ['約定日', 'ファンド名', '取引', '買付方法', '数量', '単価', '受渡金額', '決済通貨'].map(col), trades = [];
  body.forEach((r, i) => {
    const act = String(r[w] || '').normalize('NFKC').trim(), name = cleanName(r[n]);
    if (!act || /MRF|MMF|マネー・?リザーブ/i.test(name) || /コース変更|分配金/.test(act) || (c >= 0 && r[c]?.trim() && !/円|JPY/i.test(r[c].normalize('NFKC')))) return;
    const sell = /解約|売却|買取|償還|出庫/.test(act), day = toDate(r[d]), units = num(r[u]), nav = num(r[p]);
    if ((!sell && !/買付|再投資/.test(act)) || !day || !name || !Number.isInteger(units) || units <= 0 || (!sell && !(nav > 0))) return bad(i, { 約定日: r[d], 取引: act, 数量: r[u], 単価: r[p] });
    const cost = Math.round(units * nav / 10000), paid = y < 0 ? null : num(String(r[y]).normalize('NFKC').split('(')[0]); // ポイントを使った分は()の中に出る
    trades.push({ name, date: day, units, sell, ...(!sell && { nav, yen: paid && Math.abs(paid - cost) <= Math.max(2, cost * 0.001) ? paid : cost, auto: h >= 0 && /積立/.test(r[h]) }) });
  });
  if (!trades.length) throw new FormatError('取引履歴に、読める投信の取引がなかったよ。期間を「すべて」にして保存してね');
  return { kind: 'trades', records: [], trades, date };
}

// 前の「わたしの家計簿」から書き出した表
function readOld(body, col, bad) {
  const c = { d: col('日付'), n: col('内容'), c: col('分類'), a: col('金額'), f: col('出どころ'), t: col('入り先'), m: col('メモ') };
  const records = body.map((r, i) => {
    const date = toDate(r[c.d]), amount = toYen(r[c.a]), cat = String(r[c.c] || '').trim();
    if (!date || !amount) bad(i);
    const kind = cat === '振替' ? 'move' : ['給与・報酬', 'ポイント', 'その他の収入'].includes(cat) || (!r[c.f] && r[c.t]) ? 'in' : 'out';
    const rec = { kind, date, amount, merchant: cleanName(r[c.n]), memo: cleanName(r[c.m]), srcName: r[c.f] || '', dstName: r[c.t] || '' };
    if (kind !== 'move' && cat && cat !== '未分類') rec.category = cat;
    return rec;
  });
  return { kind: 'old', records };
}

// ---- メール ----
function decodeWords(s) {
  return s.replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_, cs, enc, t) => {
    const b = /b/i.test(enc) ? Buffer.from(t, 'base64') : qp(t.replace(/_/g, ' '));
    return charset(b, cs);
  });
}
function qp(s) {
  const t = s.replace(/=\r?\n/g, '');
  const out = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(t.slice(i + 1, i + 3))) { out.push(parseInt(t.slice(i + 1, i + 3), 16)); i += 2; }
    else out.push(...Buffer.from(t[i], 'latin1'));
  }
  return Buffer.from(out);
}
function charset(buf, cs) { try { return new TextDecoder(cs || 'utf-8').decode(buf); } catch { return new TextDecoder().decode(buf); } }

function parsePart(raw) {
  const m = raw.match(/\r?\n\r?\n/);
  if (!m) throw new FormatError('メールの形が読めないよ');
  const headers = {};
  for (const line of raw.slice(0, m.index).replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) headers[line.slice(0, i).toLowerCase()] ??= line.slice(i + 1).trim();
  }
  return { headers, body: raw.slice(m.index + m[0].length) };
}
function textOf({ headers, body }, depth = 0) {
  const type = headers['content-type'] || 'text/plain';
  const b = type.match(/boundary="?([^";]+)"?/i);
  if (/^multipart\//i.test(type) && b && depth < 5) {
    const parts = body.split(`--${b[1]}`).slice(1).filter((p) => !p.startsWith('--')).map((p) => parsePart(p.replace(/^\r?\n/, '')));
    const plain = parts.find((p) => /^(text\/plain|multipart)/i.test(p.headers['content-type'] || 'text/plain'));
    return textOf(plain || parts[0], depth + 1);
  }
  const enc = (headers['content-transfer-encoding'] || '').toLowerCase();
  const buf = enc === 'base64' ? Buffer.from(body, 'base64') : enc === 'quoted-printable' ? qp(body) : Buffer.from(body, 'latin1');
  let t = charset(buf, type.match(/charset="?([^";\s]+)/i)?.[1]);
  if (/^text\/html/i.test(type)) t = t.replace(/<(br|\/p|\/tr|\/div)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&yen;/g, '¥').replace(/&amp;/g, '&');
  return t;
}

function readMail(buf) {
  const mail = parsePart(buf.toString('latin1'));
  const from = decodeWords(mail.headers.from || '');
  const addr = (from.match(/<([^<>]+)>\s*$/)?.[1] || from).trim().toLowerCase();
  if (!/@(?:[a-z0-9-]+\.)*rakuten-card\.co\.jp$/.test(addr)) throw new FormatError('楽天カードからのメールじゃないから入れなかったよ');
  const subject = decodeWords(mail.headers.subject || '');
  const back = CANCEL.test(subject), use = subject.includes('カード利用');
  if (!use && !(back && /カード|利用/.test(subject))) throw new FormatError('カード利用のお知らせじゃないメールだよ');
  const records = []; let cur = null;
  for (const line of textOf(mail).normalize('NFKC').split(/\r?\n/)) {
    const m = line.match(/^\W*?ご?(利用日時?|利用先|利用金額)\s*:\s*(.+)$/u) || line.match(/(利用日時?|利用先|利用金額)\s*:\s*(.+)$/);
    if (!m) continue;
    if (m[1].startsWith('利用日')) { cur = { date: toDate(m[2]), amount: null, merchant: '', src: 'card' }; records.push(cur); }
    else if (cur && m[1] === '利用先') cur.merchant = cleanName(m[2]);
    else if (cur) cur.amount = toYen(m[2]);
  }
  if (!use && !records.length) throw new FormatError('カード利用のお知らせじゃないメールだよ');
  for (const r of records) if (r.amount > 0 && (back || saysCancel(r.merchant))) r.amount = -r.amount;
  if (!records.length || records.some((r) => !r.date || r.amount === null)) throw new FormatError('メールから日付か金額が読めなかったよ');
  const flash = subject.includes('速報');
  const id = mail.headers['message-id'];
  if (id) records.forEach((r, i) => { r.externalId = `${id}|${i}`; });
  return { kind: flash ? 'flash' : 'final', records };
}

module.exports = { readCsv, readMail, FormatError };
};
M['samples'] = (module) => {
// 練習用のうそデータ。本物の人・カードの情報は入っていない。
const { ymd } = require('./ledger');

const ago = (now, n) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n));
const SHOPS = [[0, 1280, 'スーパーれんしゅう'], [1, 680, 'セブンイレブン練習店'], [2, 3480, 'サウンドハウス'], [4, 2150, 'ドラッグれんしゅう'], [5, 1980, 'レンシユウシヨウテン']];

function mail(subject, id, body) {
  const word = (s) => `=?UTF-8?B?${Buffer.from(s).toString('base64')}?=`;
  return [`From: ${word('楽天カード(練習)')} <sample@mail.rakuten-card.co.jp>`, 'To: practice@example.invalid', `Subject: ${word(subject)}`,
    `Message-ID: <${id}@example.invalid>`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    Buffer.from(body).toString('base64').replace(/(.{76})/g, '$1\r\n')].join('\r\n');
}

function make(kind, now = new Date()) {
  const slash = (n) => ago(now, n).replaceAll('-', '/');
  if (kind === 'flash') return SHOPS.map(([n, yen], i) => [`速報${i + 1}.eml`, mail('【速報版】カード利用のお知らせ(本人ご利用分)', `flash-${ago(now, n)}-${i}`,
    `これは練習用のうそのメールです。\n\n■利用日: ${slash(n)}\n■利用金額: ${yen.toLocaleString('en-US')} 円\n■利用者: 本人\n`)]);
  if (kind === 'final') return [['確定.eml', mail('カード利用のお知らせ(本人ご利用分)', `final-${ago(now, 0)}`,
    'これは練習用のうそのメールです。\n\n' + SHOPS.map(([n, yen, shop]) => `■利用日: ${slash(n)}\n■利用先: ${shop}\n■利用者: 本人\n■支払方法: 1回\n■利用金額: ${yen.toLocaleString('en-US')} 円\n`).join('\n'))]];
  if (kind === 'card') {
    const old = [35, 48, 66, 80, 97, 125, 150].map((n, i) => [n, 9000 + i * 1700, i % 2 ? 'スーパーれんしゅう' : 'サウンドハウス']);
    const rows = [...SHOPS, [8, 12400, 'スーパーれんしゅう'], ...old].map(([n, yen, shop]) => `"${slash(n)}","${shop}","本人","1回払い","${yen}","0","${yen}"`);
    return [['楽天カード.csv', '\uFEFF' + ['"利用日","利用店名・商品名","利用者","支払方法","利用金額","支払手数料","支払総額"', ...rows].join('\r\n')]];
  }
  if (kind === 'paypay') {
    const r = (n, out, inn, what, who, id) => `${slash(n)} 12:00:00,${out},${inn},-,-,-,-,${what},${who},PayPay残高,-,-,${id}`;
    return [['PayPay.csv', '\uFEFF' + ['取引日,出金金額（円）,入金金額（円）,海外出金金額,通貨,変換レート（円）,利用国,取引内容,取引先,取引方法,支払い区分,利用者,取引番号',
      r(1, '"1,150"', '-', '支払い', 'カフェれんしゅう', 'P001'), r(3, '890', '-', '支払い', 'ローソン練習店', 'P002'),
      r(3, '-', '"5,000"', 'チャージ', '練習銀行', 'P003'), r(6, '720', '-', '支払い', '練習書店', 'P004')].join('\r\n')]];
  }
  if (kind === 'rakutenbank') {
    const r = (n, v, left, what) => `${slash(n).replaceAll('/', '')},${v},${left},${what}`;
    return [['楽天銀行.csv', ['取引日,入出金(円),取引後残高(円),入出金内容', r(20, 180000, 260000, '給与 レンシユウカイシヤ'), r(15, -30000, 230000, 'ATM出金'), r(10, -9500, 220500, '練習電力'),
      r(3, -5000, 215500, 'PayPayチャージ'), r(2, -26500, 189000, '楽天カードサービス')].join('\r\n')]];
  }
  if (kind === 'yucho') return [['ゆうちょ.csv', ['お客さま口座情報', '取引日,入出金明細ＩＤ,受入金額（円）,払出金額（円）,詳細１,詳細２,現在（貸付）高',
    `${slash(12).replaceAll('/', '')},1,,"3,200",払込み,練習水道,"46,800"`, `${slash(6).replaceAll('/', '')},2,"10,000",,振込,レンシユウ,"56,800"`].join('\r\n')]];
  return null;
}
module.exports = { make };
};
M['vault'] = (module) => {
// 家計簿のデータを、合言葉から作った鍵で暗号化してしまっておく(PBKDF2-SHA256 → AES-256-GCM)。
// 合言葉は保存しない。鍵は、取り出せない形(extractable: false)でこの端末のブラウザの中だけに置き、次からは合言葉なしで開く。
// バックアップに鍵は入らないので、別の端末で戻すときや「鍵をかける」のあとは合言葉がいる。
const ITER = 600000;
const b64 = (u) => { let s = ''; for (const c of new Uint8Array(u)) s += String.fromCharCode(c); return btoa(s); };
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
class VaultError extends Error {}

function checkBox(b) {
  if (b?.app !== 'kakeibo' || b.v !== 1 || !Number.isInteger(b.iter) || b.iter < 100000 || b.iter > 5000000 || ![b.salt, b.iv, b.data].every((x) => typeof x === 'string')) throw new VaultError('家計簿のバックアップじゃないみたい');
  return b;
}
async function derive(pass, salt, iter) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

class Vault {
  constructor(store) { this.store = store; } // store: { get(名前), set(値, 名前), del(名前) }。名前は box(暗号化したデータ)か key(鍵)
  async exists() { return Boolean(await this.store.get()); }
  async create(pass, data) {
    if ([...pass].length < 8) throw new VaultError('合言葉は8文字以上にしてね');
    if (await this.exists()) throw new VaultError('もう家計簿があるよ');
    this.salt = rand(16); this.iter = ITER; this.key = await derive(pass, this.salt, ITER);
    await this.save(data); await this.remember();
  }
  async remember() { try { await this.store.set({ key: this.key, salt: b64(this.salt) }, 'key'); } catch (e) { console.error(e); } } // 置けなくても、次に合言葉を聞くだけ
  async forget() { await this.store.del('key'); }
  // 前に合言葉で開いた端末なら、その鍵で開く。開けなければ null(合言葉を聞く)
  async resume() {
    const box = await this.store.get(), k = await this.store.get('key');
    if (!box || !k?.key || k.salt !== box.salt) return null;
    try { return await this.read(k.key, checkBox(box)); } catch (e) { if (e instanceof VaultError) return null; throw e; }
  }
  async open(pass, box) { return this.read(await derive(pass, un64(box.salt), box.iter), box); }
  async read(key, box) {
    let raw;
    try { raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv) }, key, un64(box.data)); }
    catch { throw new VaultError('合言葉がちがうみたい'); }
    Object.assign(this, { key, salt: un64(box.salt), iter: box.iter });
    return JSON.parse(new TextDecoder().decode(raw));
  }
  async unlock(pass) { const data = await this.open(pass, checkBox(await this.store.get())); await this.remember(); return data; }
  async save(data) {
    const iv = rand(12); // 保存のたびに新しくする
    const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(JSON.stringify(data)));
    await this.store.set({ app: 'kakeibo', v: 1, iter: this.iter, salt: b64(this.salt), iv: b64(iv), data: b64(enc) });
  }
  async backup() { return JSON.stringify(await this.store.get()); } // 暗号化されたまま
  async restore(text, pass) {
    let box; try { box = JSON.parse(text); } catch { throw new VaultError('家計簿のバックアップじゃないみたい'); }
    const data = await this.open(pass, checkBox(box)); // 開けると確かめてから入れかえる
    await this.store.set(box); await this.remember();
    return data;
  }
  async erase() { await this.forget(); await this.store.del(); this.key = null; }
}

// ブラウザの中の保存場所
function idbStore(name) {
  const run = (mode, fn) => new Promise((ok, ng) => {
    const o = indexedDB.open(name, 1);
    o.onupgradeneeded = () => o.result.createObjectStore('kv');
    o.onerror = () => ng(o.error);
    o.onsuccess = () => {
      const t = o.result.transaction('kv', mode), r = fn(t.objectStore('kv'));
      t.oncomplete = () => { o.result.close(); ok(r.result); };
      t.onabort = t.onerror = () => { o.result.close(); ng(t.error); };
    };
  });
  return { get: (k = 'box') => run('readonly', (s) => s.get(k)), set: (v, k = 'box') => run('readwrite', (s) => s.put(v, k)), del: (k = 'box') => run('readwrite', (s) => s.delete(k)) };
}
module.exports = { Vault, VaultError, idbStore };
};
M['mail'] = (module) => {
// カードのメールを読む。Gmailとはこのアプリが直接やりとりして、あいだに別のサーバーは入らない。
// 使う許可は「読むだけ」(gmail.readonly)。メールの本文は保存せず、日付・店名・金額だけ家計簿に入れる。
const { readMail, FormatError } = require('./importers');
const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
class LoginError extends Error {}

function gmailBox(token, fetch_ = fetch) {
  const call = async (path) => {
    let r;
    try { r = await fetch_(API + path, { headers: { Authorization: `Bearer ${token}` } }); } catch { throw new Error('ネットにつながらなくて、メールを読めなかったよ'); }
    if (r.status === 401) throw new LoginError('Gmailにつなぎ直してね');
    if (!r.ok) throw new Error(`Gmailを読めなかったよ(${r.status})`);
    return r.json();
  };
  return {
    async list() {
      const ids = []; let page = '';
      do {
        const r = await call(`/messages?${new URLSearchParams({ q: '{from:rakuten-card.co.jp from:mail.rakuten-card.co.jp} newer_than:120d', maxResults: '500', ...(page && { pageToken: page }) })}`);
        ids.push(...(r.messages || []).map((m) => m.id)); page = r.nextPageToken;
      } while (page);
      return ids;
    },
    async get(id) { const r = await call(`/messages/${encodeURIComponent(id)}?format=raw`); return { at: Number(r.internalDate), raw: Buffer.from(r.raw, 'base64') }; },
  };
}

// まだ読んでいないメールを集める。done(id)=読みずみか
async function collect(box, done) {
  const ids = (await box.list()).filter((id) => !done(id)), got = [];
  for (let i = 0; i < ids.length; i += 5) got.push(...await Promise.all(ids.slice(i, i + 5).map(async (id) => ({ id, ...await box.get(id) }))));
  return got.sort((a, b) => a.at - b.at);
}
// 集めたメールを家計簿に入れる。読めなかった利用メールは「読みずみ」にしないで、次にもう一度ためす
function apply(ledger, mails) {
  const out = { added: 0, merged: 0, skipped: 0, unread: 0 };
  return ledger.transaction(() => {
    for (const m of mails) {
      if (ledger.mails.has(m.id)) continue;
      try { const r = ledger.importRecords(readMail(m.raw)); for (const k of ['added', 'merged', 'skipped']) out[k] += r[k]; }
      catch (e) {
        if (!(e instanceof FormatError)) throw e;
        if (!/じゃない/.test(e.message)) { out.unread++; continue; } // 利用のお知らせ以外は、とばして読みずみにする
      }
      ledger.mails.add(m.id);
    }
    return out;
  });
}

// ---- Googleの許可画面 ----
function loginUrl({ clientId, redirect, state, silent, hint }) {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: clientId, redirect_uri: redirect, response_type: 'token', scope: SCOPE, state, ...(silent && { prompt: 'none' }), ...(hint && { login_hint: hint }) })}`;
}
function readReturn(hash, state) { // もどってきたときの #access_token=...
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  if (!p.has('access_token') && !p.has('error')) return null;
  if (!state || p.get('state') !== state) return { error: 'state' }; // 自分が始めたログインじゃない
  if (p.has('error')) return { error: p.get('error') };
  if (!(p.get('scope') || '').split(' ').includes(SCOPE)) return { error: 'scope' };
  return { token: p.get('access_token') };
}
module.exports = { gmailBox, collect, apply, loginUrl, readReturn, LoginError };
};
M['prices'] = (module) => {
// 投信の値段(基準価額)。三菱UFJアセットマネジメントが公式に出している「投信情報API」を、開いた時に直接読む。
// どの投信を持っているかが相手にわからないように、いつも全部の投信をまとめて取り、選ぶのはこの端末の中でする。
const { validDate } = require('./ledger');
const { sameDay } = require('./calendar');
const URL_ = 'https://developer.am.mufg.jp/fund_information_all_';

const plain = (s) => String(s ?? '').normalize('NFKC').trim();
const key = (s) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// date を渡すと、その日の値段。休みの日は null
async function fetchFunds(fetch_ = fetch, date = '') {
  let j;
  try {
    const r = await fetch_(URL_ + (date ? `date/base_date/${date.replaceAll('-', '')}/` : 'latest/'), { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(String(r.status));
    j = await r.json();
  } catch { throw new Error('投信の値段を取れなかったよ'); }
  if (date && j?.errors?.error_list?.some((e) => e.code === 'E00026')) return null;
  const list = (Array.isArray(j?.datasets) ? j.datasets : []).map((x) => ({
    code: String(x.association_fund_cd || ''), name: plain(x.fund_name).slice(0, 100), nav: x.nav, date: String(x.base_date || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'),
  })).filter((x) => /^[0-9A-Z]{8}$/.test(x.code) && x.name && Number.isFinite(x.nav) && x.nav > 0 && x.nav < 1e8 && validDate(x.date) && !/上場投信|ETF/.test(x.name)); // ETFは値段の数え方がちがう
  if (!list.length) throw new Error('投信の値段の形が変わったみたい');
  return list;
}

// CSVの名前から同じ投信を探す。名前のうしろに愛称がつくことがあるので、いちばん長く合うものを選ぶ
function find(name, list, base) {
  const n = key(name), near = (x) => !base || Math.abs(x.nav / base - 1) < 0.3; // 値段がかけ離れていたら別の投信
  const exact = list.find((x) => key(x.name) === n);
  const hit = exact || list.filter((x) => key(x.name).length >= 8 && n.startsWith(key(x.name))).sort((a, b) => key(b.name).length - key(a.name).length)[0];
  return hit && near(hit) ? hit : null;
}
// 注文した日(休みなら次の営業日)と、その次の営業日の値段。get(日付) は一覧か null
async function buyPrices(order, latest, get) {
  const out = [], d = new Date(`${order}T00:00:00Z`);
  for (let i = 0; i < 20 && out.length < 2; i++, d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10); if (date > latest) break;
    if ([0, 6].includes(d.getUTCDay())) continue;
    const list = await get(date); if (list) out.push({ date, list });
  }
  return [out[0] || null, out[1] || null];
}
// この一覧にない会社の投信のうち、同じ指数に合わせて動くもの。買った日の値段との倍率をかけて、今の値段を計算する
const LIKE = [[/^楽天プラスsp500インデックスファンド/, '03311187'], [/^楽天プラスオールカントリー株式インデックスファンド/, '0331418A']];
const like = (name) => LIKE.find(([re]) => re.test(key(name)))?.[1] || '';
module.exports = { fetchFunds, find, buyPrices, sameDay, like };
};
M['main'] = (module) => {
// 画面(ui.js)と家計簿の本体をつなぐ。サーバーは使わず、全部この端末の中で動く。
const { Ledger, InputError, ymd } = require('./ledger');
const { readCsv, FormatError } = require('./importers');
const { Vault, VaultError, idbStore } = require('./vault');
const mail = require('./mail');
const samples = require('./samples');
const prices = require('./prices');

const CLIENT_ID = window.KAKEIBO_CLIENT_ID || '';
const practice = !CLIENT_ID; // Gmailの番号が入るまでは練習モード
const vault = new Vault(idbStore(practice ? 'kakeibo-practice' : 'kakeibo'));
const HERE = location.origin + location.pathname;
let ledger = null, token = '', log = [], fake = [], syncing = null, status = '';
const say = (ok, text) => { log = [{ at: new Date().toLocaleTimeString('ja-JP'), ok, text }, ...log].slice(0, 20); };

// 変えるときは1つずつ順番に。保存に失敗したら変える前に戻す
let queue = Promise.resolve();
function change(fn) {
  const job = queue.then(async () => {
    const before = ledger.dump();
    try { const r = fn(); ledger.gaps(); await vault.save(ledger.dump()); return r; } catch (e) { ledger.load(before); throw e; }
  });
  queue = job.catch(() => {});
  return job;
}

function sync() { return (syncing ||= doSync().finally(() => { syncing = null; })); }
async function doSync() {
  const box = practice ? { list: async () => fake.map((m) => m.id), get: async (id) => fake.find((m) => m.id === id) } : token && mail.gmailBox(token);
  if (!box) { status = 'Gmailにつながってないよ'; return; }
  try {
    const got = await mail.collect(box, (id) => ledger.mails.has(id));
    const r = got.length ? await change(() => mail.apply(ledger, got)) : { added: 0, merged: 0, unread: 0 };
    if (r.added || r.merged) say(true, `メール: 新しく${r.added}件、まとめた${r.merged}件`);
    if (r.unread) say(false, `読めないカードのメールが${r.unread}通あるよ`);
    status = `${new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}にメール確認${r.unread ? `(読めないのが${r.unread}通)` : ''}`;
  } catch (e) {
    if (e instanceof mail.LoginError) token = '';
    status = e.message; say(false, e.message);
  }
}

// 投信の値段。全部の投信の一覧は1つの画面で1回だけ取り、3時間たったら取り直す
let funds = null;
async function fundList() {
  if (!funds || Date.now() - funds.at > 3 * 3600000) funds = { at: Date.now(), list: await prices.fetchFunds() };
  return funds.list;
}
const days = new Map(); // 日付 → その日の値段(休みは null)
const dayList = async (date) => { if (!days.has(date)) days.set(date, await prices.fetchFunds(undefined, date)); return days.get(date); };
async function priceBuys(latest) {
  try {
    for (const b of ledger.buysToPrice(latest)) { const [first, next] = await prices.buyPrices(b.order, latest, dayList); if (first) await change(() => ledger.recordBuy(b.id, first, next, prices.sameDay)); }
  } catch (e) { ledger.d.priceAt = 0; throw e; } // 次に開いたときにもう一回
}
let pricing = Promise.resolve(); // 重ならないように順番に
const updatePrices = () => (pricing = pricing.then(doPrices).catch(console.error));
async function doPrices() {
  if (!ledger) return;
  if (ledger.missing().length) await change(() => ledger.guess());
  const d = ledger?.d; if (!d?.funds.length || Date.now() - d.priceAt < 3 * 3600000) return;
  try {
    const list = await fundList(); await change(() => { ledger.setPrices(list, prices.find, prices.like); ledger.d.priceAt = 0; }); // 途中で閉じられたら、次に開いたときに続きを取る
    for (const f of ledger.unscaled()) { const l = await dayList(f.date); if (l) await change(() => ledger.setRatio(f.id, l, list)); }
    await priceBuys(list.reduce((m, x) => (x.date > m ? x.date : m), ''));
    await change(() => { ledger.d.priceAt = Date.now(); });
  } catch (e) { if (log[0]?.text !== e.message) say(false, e.message); }
}

const L = (name) => (b) => change(() => ledger[name](b));
const actions = {
  '/api/add': L('addManual'), '/api/update': L('update'), '/api/category': L('setCategory'), '/api/move': L('setMove'), '/api/move/forget': L('forgetMove'), '/api/move/split': L('splitMove'), '/api/delete': L('remove'), '/api/cancel': async (b) => { await change(() => ledger.cancel(b)); await updatePrices(); }, '/api/same': L('resolveSame'),
  '/api/settings': L('saveSettings'), '/api/category/save': L('saveCategory'), '/api/category/sort': L('sortCategory'), '/api/income/save': L('saveIncome'), '/api/income/sort': L('sortIncome'), '/api/income/delete': L('deleteIncome'), '/api/income/forget': L('forgetIn'), '/api/category/delete': L('deleteCategory'), '/api/rule/delete': L('forget'),
  '/api/account/save': L('saveAccount'), '/api/account/delete': L('deleteAccount'), '/api/rec/save': L('saveRec'), '/api/rec/delete': L('deleteRec'),
  '/api/fund/delete': L('deleteFund'), '/api/prices': updatePrices, '/api/funds': async () => ({ list: await fundList() }),
  '/api/extra': L('setExtra'), '/api/lent/back': L('repay'), '/api/lent/link': L('linkBack'), '/api/lent/drop': L('giveUp'), '/api/lent/undo': L('unBack'),
  '/api/paybank': (b) => change(() => ledger.setPayBank(b)),
  '/api/buyday': async (b) => { await change(() => ledger.setBuyDay(b)); await updatePrices(); },
  '/api/tsumi': async (b) => { await change(() => ledger.setTsumi(b)); await updatePrices(); },
  '/api/spot/save': async (b) => { await change(() => ledger.saveSpot(b)); await updatePrices(); }, '/api/spot/delete': async (b) => { await change(() => ledger.deleteSpot(b)); await updatePrices(); },
  '/api/predict': async (b) => ledger.predict(b),
  '/api/fund/save': async ({ id, code, units, plan }) => { const fund = id ? null : (await fundList()).find((x) => x.code === code); await change(() => ledger.saveFund({ id, fund, units, plan })); await updatePrices(); },
  '/api/upload': async ({ name, bytes }) => {
    if (bytes.length > 10 * 1024 * 1024) throw new InputError('ファイルが大きすぎるよ');
    try {
      const got = readCsv(Buffer.from(bytes), name), r = await change(() => ledger.importRecords(got));
      const message = got.kind === 'trades' ? r.stale ? '楽天証券の取引履歴: もっと新しい残高が入ってるから、変えなかったよ' : `楽天証券の取引履歴: 買った記録${got.trades.filter((t) => !t.sell).length}件の約定日と値段を入れたよ`
        : got.kind === 'invest' ? r.stale ? '楽天証券: もっと新しい残高が入ってるから、変えなかったよ'
        : `楽天証券: ${got.balance.date.replaceAll('-', '/')}の残高にしたよ${got.cash ? '(預り金も入ってる)' : '(預り金は入ってない)'}${got.noGain ? `。プラスマイナスが読めない商品が${got.noGain}件あって、合計は出してないよ` : ''}` : `${name}: 新しく${r.added}件、まとめた${r.merged}件、もう入ってた${r.skipped}件${ledger.autos ? `、割り勘の返金${ledger.autos}件` : ''}`;
      if (!r.stale) await updatePrices(); // 新しい積立が入っていたら、約定日と値段を調べる
      say(true, message);
      const miss = got.unread?.length ? `読めなくて入れてない行が${got.unread.length}つあるよ。${got.unread.slice(0, 5).join('、')}` : '';
      if (miss) say(false, `${name}: ${miss}`);
      const ms = got.records.map((t) => t.date.slice(0, 7)).sort(), jp = (m) => `${m.slice(0, 4)}年${Number(m.slice(5))}月`; // 何月の分か
      const span = ms.length ? `(${ms[0] === ms.at(-1) ? '' : `${jp(ms[0])}〜`}${jp(ms.at(-1))}の分)` : '';
      return { message: `${message}${span}${miss ? `。${miss}` : ''}`, month: ms.at(-1) || '' };
    } catch (e) { if (e instanceof FormatError) say(false, `${name}: ${e.message}`); throw e; }
  },
  '/api/practice': async ({ kind }) => {
    if (!practice) throw new InputError('練習モードだけで使えるよ');
    for (const [n, c] of samples.make(kind)) {
      if (/\.csv$/.test(n)) await actions['/api/upload']({ name: n, bytes: Buffer.from(c) });
      else if (!fake.some((m) => m.id === `練習-${n}`)) fake.push({ id: `練習-${n}`, at: Date.now() + fake.length, raw: Buffer.from(c) }); // うその受信箱に届く
    }
    await sync();
  },
  '/api/reset': async () => { if (!practice) throw new InputError('練習モードだけで使えるよ'); fake = []; log = []; await change(() => ledger.load(new Ledger().dump())); },
  '/api/sync': sync,
};
const nice = (e) => (e instanceof InputError || e instanceof FormatError || e instanceof VaultError ? e : (console.error(e), new Error(e?.message?.startsWith('投信の値段') ? `${e.message}。ネットにつないで、もう一回ためしてね` : 'うまくいかなかったよ')));

window.kakeibo = {
  practice,
  async api(path, data) {
    try {
      if (data) return (await actions[path](data)) ?? {};
      const url = new URL(path, HERE), p = Object.fromEntries(url.searchParams);
      if (url.pathname === '/api/search') return ledger.search(p);
      if (url.pathname === '/api/shop') return ledger.shop(p);
      if (url.pathname === '/api/lent/matches') return ledger.backMatches(p);
      if (url.pathname === '/api/card') return ledger.card(p);
      if (url.pathname === '/api/history') return ledger.history(p);
      return { ...ledger.summary(p.month || ymd(new Date()).slice(0, 7)), log, mail: { status, connected: practice || Boolean(token) } };
    } catch (e) { throw nice(e); }
  },
  exists: () => vault.exists(),
  // 合言葉で開く / 新しく作る / バックアップから戻す / この端末の鍵で開く(resume。開けなければ false)
  async open(how, pass, text) {
    try {
      if (how === 'create') { const l = new Ledger(); await vault.create(pass, l.dump()); ledger = l; }
      else if (how === 'resume') { const d = await vault.resume(); if (!d) return false; ledger = new Ledger(d); }
      else ledger = new Ledger(how === 'restore' ? await vault.restore(text, pass) : await vault.unlock(pass));
      navigator.storage?.persist?.().catch(() => {});
      await change(() => ledger.runDue());
      return true;
    } catch (e) { ledger = null; throw nice(e); }
  },
  isOpen: () => Boolean(ledger),
  due: () => change(() => ledger.runDue()),
  backup: () => queue.then(() => vault.backup()),
  lock: () => queue.then(() => vault.forget()), // 次は合言葉がいる
  erase: () => vault.erase(),
  login(silent = false) {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('kakeibo-login', JSON.stringify({ state, silent, at: Date.now() }));
    location.assign(mail.loginUrl({ clientId: CLIENT_ID, redirect: HERE, state, silent }));
  },
  // 開いた直後に1回。Googleから戻ってきたところなら鍵を受け取り、そうでなければだまってつなぎに行く
  async start() {
    if (practice) return;
    let saved = null; try { saved = JSON.parse(localStorage.getItem('kakeibo-login')); } catch { /* こわれていたら無視 */ }
    const back = mail.readReturn(location.hash, saved && Date.now() - saved.at < 600000 ? saved.state : '');
    if (back) {
      history.replaceState(null, '', HERE); localStorage.removeItem('kakeibo-login');
      if (back.token) { token = back.token; localStorage.setItem('kakeibo-linked', '1'); } else status = 'Gmailにつなげなかったよ。「つなぐ」を押してね';
      return;
    }
    if (!localStorage.getItem('kakeibo-linked') || (saved?.silent && Date.now() - saved.at < 60000)) return; // くり返し行ったり来たりしない
    try { const r = await fetch(`ping.txt?${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) }); if (!r.ok) return; } catch { status = '今はネットにつながってないよ'; return; }
    this.login(true); await new Promise(() => {}); // 画面が切りかわるのを待つ
  },
};
};
require('./main');
})();
(() => {
const { icon, slots } = (() => { const module = {};
// 分類のアイコン(24×24の線画)と色。名前がないものはハート
const I = {
  食費: ['#e8842b', 'M7 3v18M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2 1.5-3 4-3 8h3'],
  日用品: ['#3fa34d', 'M10 3h4v3h-4zM9 6h6l2 4v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9zM7 14.500c1.700-1.500 3.300 1.500 5 0s3.300-1.500 5 0'],
  交通費: ['#a5673f', 'M7 3h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 11h14M9 14.500h.01M15 14.500h.01M8 18l-2 3M16 18l2 3'],
  '健康・医療': ['#dc4437', 'M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 7h16v13H4zM12 10.500v6M9 13.500h6'],
  '現金・カード': ['#5b8c2a', 'M18 9V6H6a2 2 0 0 0 0 4M4 8v9a2 2 0 0 0 2 2h14V10H6M16 14.500h.01'],
  音楽: ['#dc4437', 'M9 18V5l11-2v13M9 18a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0zM20 16a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0z'],
  '趣味・娯楽': ['#8a56d8', 'M7 7.500h10a5 5 0 0 1 4.700 6.700c-1 3.300-3.700 3.300-4.900.800L16 13.500H8L7.200 15c-1.200 2.500-3.900 2.500-4.900-.800A5 5 0 0 1 7 7.500zM8 9.500v2.400M6.800 10.700h2.400M16 10.700h.01'],
  '衣服・美容': ['#3557c2', 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-1 2-7 2-8 0z'],
  特別な支出: ['#c99a1a', 'M12 3l2.700 5.800 6.300.800-4.600 4.300 1.200 6.300L12 17l-5.600 3.200 1.200-6.300L3 9.600l6.300-.800z'],
  交際費: ['#1f968c', 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6zM16 4.500a3.500 3.500 0 0 1 0 6.300M18 14.300c2 .800 3.500 2.700 3.500 5.700'],
  '水道・光熱費': ['#c99a1a', 'M9.500 18h5M10.500 21h3M12 3a6 6 0 0 0-3.600 10.800c.700.600 1 1.200 1 2.200h5.200c0-1 .300-1.600 1-2.200A6 6 0 0 0 12 3z'],
  通信費: ['#2c7fd6', 'M8 2.500h8A1.500 1.500 0 0 1 17.500 4v16a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 20V4A1.500 1.500 0 0 1 8 2.500zM11 18.500h2'],
  '教養・教育': ['#3557c2', 'M12 6c-2-1.500-5-2-9-1.500V19c4-.500 7 0 9 1.500 2-1.500 5-2 9-1.500V4.500C17 4 14 4.500 12 6zM12 6v14.500'],
  自動車: ['#2c7fd6', 'M5 11l2-5.500h10l2 5.500M3.500 11h17v6h-17zM6 17v2.500M18 17v2.500M7 14h.01M17 14h.01'],
  住宅: ['#a5673f', 'M3.500 11.500 12 4l8.500 7.500M6 9.800V20h12V9.800M10 20v-5.500h4V20'],
  '税・社会保障': ['#6b7580', 'M6 3h9l4 4v14H6zM14.500 3v4.500H19M9 12h6M9 16h6'],
  保険: ['#e0559a', 'M12 3l7.500 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6zM9 12l2 2 4-4'],
  投資: ['#3fa34d', 'M3 17l6-6 4 4 8-9M15.500 6H21v5.500'],
  その他: ['#6b7580', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12h.01M12 12h.01M16 12h.01'],
  '給与・報酬': ['#3fa34d', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 7.500l3 4.500 3-4.500M12 12v5M9.500 12.500h5M9.500 15h5'],
  ポイント: ['#c99a1a', 'M12 3l2.700 5.800 6.300.800-4.600 4.300 1.200 6.300L12 17l-5.600 3.200 1.200-6.300L3 9.600l6.300-.800z'],
};
I.すべて = ['#56616c', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'];
I.未分類 = ['#6b7580', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.700a2.500 2.500 0 1 1 3.700 2.200c-.800.500-1.200 1-1.200 1.900M12 16.800h.01'];
I.その他の収入 = I.その他; I.使途不明金 = I.未分類;
const HEART = ['#e0559a', 'M12 20.500S3.500 15.500 3.500 9.300A4.500 4.500 0 0 1 12 7.300a4.500 4.500 0 0 1 8.500 2c0 6.200-8.500 11.200-8.500 11.200z'];
function icon(name) {
  const [color, d] = Object.hasOwn(I, name) ? I[name] : HEART, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('stroke', color); p.setAttribute('d', d); svg.append(p);
  return svg;
}
// 円グラフの色(1〜8)。分類のアイコンに近い色を先に選ぶ。CLASH=となり合うと見分けにくい組なので、ならべない
const NEAR = { '#3557c2': 1, '#2c7fd6': 1, '#e8842b': 2, '#1f968c': 3, '#c99a1a': 4, '#a5673f': 4, '#e0559a': 5, '#3fa34d': 6, '#5b8c2a': 6, '#8a56d8': 7, '#dc4437': 8 };
const CLASH = new Set(['17', '24', '25', '26', '28', '35', '36', '46', '48', '58', '68']), clash = (a, b) => CLASH.has(a < b ? `${a}${b}` : `${b}${a}`);
// names=大きい順(8つまで)、ring=最後と最初もとなり合う
function slots(names, ring = true) {
  const put = (got) => {
    if (got.length === names.length) return ring && got.length > 1 && clash(got[0], got.at(-1)) ? null : got;
    const name = names[got.length], like = NEAR[(Object.hasOwn(I, name) ? I[name] : HEART)[0]];
    for (const c of [like, 1, 2, 3, 4, 5, 6, 7, 8]) if (c && !got.includes(c) && !(got.length && clash(got.at(-1), c))) { const r = put([...got, c]); if (r) return r; }
    return null;
  };
  return put([]) || names.map((_, i) => i + 1);
}
module.exports = { icon, slots };
return module.exports; })();
const $ = (id) => document.getElementById(id);
const yen = (n) => `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('ja-JP')}円`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const toInt = (s) => { const t = String(s).normalize('NFKC').replace(/[,\s円¥]/g, ''); return /^-?\d+$/.test(t) ? Number(t) : NaN; };
const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`;
let side = ''; // 記録で見るもの(''=全部 / out=支出 / in=収入)
let only = ''; // 収支の記録を、どの分類にしぼっているか
let calDay = ''; // カレンダーで選んだ日
let month = '', D = null, view = 'home', last = '';
// 別の画面。{ acc: 口座 } / { acc, fund: 投信 } / { card: カード } / { month } / { month, cat }。more=その画面に出す記録
let page = {}, accLimit = 50, more = null;

// ---- 通信 ----
function fail(e) { $('error').textContent = e.message; $('error').hidden = false; }
const K = window.kakeibo, api = (path, data) => K.api(path, data);
async function act(path, data) {
  $('error').hidden = true;
  try { const v = await api(path, data); await load(true); return v; } catch (e) { fail(e); return null; }
}
const query = () => new URLSearchParams({ month, q: $('q').value, category: only, kind: side, noBill: 1 });
async function load(force) {
  if (!K.isOpen()) return;
  // 選んでる最中や入力画面を開いてる間は、画面を勝手に変えない
  if (dragging || sw?.on || !force && ($('dlg').open || document.activeElement?.tagName === 'SELECT')) return;
  try {
    const d = await api(`/api/summary${month ? `?month=${month}` : ''}`);
    const first = !D; D = d; month = d.month;
    const list = view === 'flow' ? await api(`/api/search?${query()}`) : null;
    if (!calDay.startsWith(month)) calDay = d.today.startsWith(month) ? d.today : '';
    const byDay = view === 'flow' && flow === 'cal' ? await dayList() : null;
    if (view === 'page' && page.acc && !d.accounts.some((a) => a.id === page.acc)) view = page.from || 'home'; // 消した口座
    more = view !== 'page' ? null : page.shop ? await api(`/api/shop?${new URLSearchParams({ name: page.shop })}`) : page.card ? await api(`/api/card?${new URLSearchParams({ id: page.card })}`) : page.acc ? await api(`/api/history?${new URLSearchParams({ account: page.acc, limit: accLimit })}`) : page.cat ? await api(`/api/search?${new URLSearchParams({ month: page.month, category: page.cat })}`) : null;
    const s = JSON.stringify([d, list, view, page, more, byDay]);
    if (!force && s === last) return;
    last = s; if (first) $('date').value = d.today;
    draw(); if (list) drawList(list); if (byDay) drawDay(byDay);
  } catch (e) { fail(e); }
}

// ---- 表示 ----
const options = (list, value) => list.map(([v, n]) => el('option', { value: v, textContent: n, selected: v === value }));
const accOpts = (value, blank = '選ばない') => options([['', blank], ...D.accounts.map((a) => [a.id, a.name])], value);
const signed = (n) => `${n > 0 ? '+' : ''}${yen(n)}`;
const spent = (n) => signed(-n || 0); // 支出は「−」。返金は「+」になる
const tone = (v) => (/^[−-]/.test(v) ? 'minus' : v.startsWith('+') ? 'plus' : ''); // マイナスは赤、プラスは緑
const accName = (id) => D.accounts.find((a) => a.id === id)?.name || '';
const cashId = () => (D.accounts.find((a) => a.id === 'cash') || D.accounts.find((a) => a.type === 'cash'))?.id || ''; // 手で入れる支出は、はじめから現金にしておく
const keep = (sel, opts) => { const v = sel.value; sel.replaceChildren(...opts); sel.value = v; if (sel.selectedIndex < 0) sel.selectedIndex = 0; };
// 分類は「大カテゴリ/小カテゴリ」。同じ名前の小カテゴリが2つ以上あるものは、大カテゴリも書く
const catName = (c) => { const [b, s] = c.split('/'); return s === undefined ? b : s ? `${b} › ${s}` : `${b}(小カテゴリなし)`; };
const subName = (c) => { const [b, s] = c.split('/'); return s === 'その他' || D.categories.includes(s) || D.categories.filter((x) => D.subs[x].includes(s)).length > 1 ? `${s}(${b})` : s; };
// 引き出しやカードの引き落としは支出ではないので、選ぶところには出さない。設定としぼりこみでは、その分類の記録があるときだけ出す
const moveOf = (t) => (t.kind === 'out' && t.amount > 0 && !t.lent && ['bank', 'pay'].includes(D.accounts.find((a) => a.id === t.src)?.type) ? { id: t.id, src: t.src } : null); // 振替にできる記録
const moveName = (to) => (to === 'bill' ? 'カードの引き落とし' : to === 'cash' ? '現金の引き出し' : `${accName(to)}へ`);
const MOVES = '現金・カード', canPick = (c, value) => c !== MOVES || (value || '').split('/')[0] === c;
const catOptions = (value) => D.categories.filter((c) => canPick(c, value)).map((c) => (D.subs[c].length ? el('optgroup', { label: c }, ...options([[c, c], ...D.subs[c].map((s) => [`${c}/${s}`, subName(`${c}/${s}`)])], value)) : options([[c, c]], value)[0]));
const none = (t) => el('p', { className: 'note', textContent: t });
function bars(box, rows, click) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  box.replaceChildren(...(rows.length ? rows.map((r) => {
    const i = el('i'); i.style.width = `${Math.max(0, r.value) / max * 100}%`;
    return el(click ? 'button' : 'div', { className: 'bar', title: `${r.name}: ${yen(r.value)}`, onclick: click ? () => click(r.name, r) : null }, el('span', { textContent: r.name }), el('div', {}, i), el('span', { textContent: yen(r.value) }));
  }) : [none('記録なし')]));
}
// under: 金額の下に小さく出すもの(評価損益)
const line = (name, sub, value, onclick, cls = '', under = null) => el(onclick ? 'button' : 'div', { className: `line ${cls}`, onclick }, el('span', { textContent: name }, ...(sub ? [el('small', { textContent: sub })] : [])), el('b', { className: tone(value), textContent: value }, ...(under ? [under] : [])));

const small = (...a) => a.filter(Boolean).join('・');
// まだ買っていない積立。残高にはもう入っている
const plan = (a) => (a.id === 'rakutensec' && D.pending ? `うち${yen(D.pending.amount)}は${md(D.pending.date)}ごろに買う予定` : '');
// 損益。払った額にたいする%も出す
const gainText = (g, cost) => `${signed(g)}${cost > 0 ? `(${g > 0 ? '+' : g < 0 ? '−' : ''}${Math.abs(g / cost * 100).toFixed(2)}%)` : ''}`;
const gainTag = (g, cost = 0) => (g === null ? null : el('small', { className: g > 0 ? 'up' : g < 0 ? 'down' : '', textContent: gainText(g, cost) }));
const manyInvest = () => D.accounts.filter((x) => x.type === 'invest' && x.gain !== null).length > 1;
const accLine = (a) => line(a.name, a.balance === null ? '' : plan(a), a.balance === null ? '未入力' : yen(a.balance), () => open({ acc: a.id }), 'go', a.type === 'invest' && a.balance !== null ? gainTag(a.gain, manyInvest() ? 0 : D.invest?.cost) : null);

// 証券の口座が2つ以上あるときだけ、評価損益の合計も出す
const investLine = () => (manyInvest() ? [line('証券の評価損益の合計', '', '', null, '', gainTag(D.invest.gain, D.invest.cost))] : []);
function draw() {
  const { food, settings: st, today } = D, now = month === today.slice(0, 7), over = food.remaining < 0;
  $('month').textContent = `${month.slice(0, 4)}年${Number(month.slice(5))}月`;
  $('next').disabled = month >= today.slice(0, 7);
  $('heroLabel').textContent = over ? '食費、予算をこえてるよ' : now ? '今月の食費、あと' : 'この月の食費の残り';
  $('remaining').textContent = over ? `${yen(-food.remaining)}オーバー` : yen(food.remaining);
  $('remaining').classList.toggle('over', over);
  $('heroUsed').textContent = `${yen(food.spent)} / ${yen(st.foodBudget)}`; $('heroDay').textContent = now && !over ? `1日${yen(food.perDay)}まで` : '';
  const pct = st.foodBudget ? Math.min(100, Math.max(0, food.spent / st.foodBudget * 100)) : 100;
  $('meterFill').style.width = `${pct}%`; $('meter').setAttribute('aria-label', `予算の${Math.round(pct)}%を使用`);
  document.body.classList.toggle('sub', view !== 'flow'); if (view === 'page') drawPage();
  const tab = view === 'page' ? page.from || 'home' : view;
  $('vTitle').textContent = { svc: '口座・サービス', home: '入力', flow: '収支', asset: '資産', set: '設定' }[tab]; $('addTx').hidden = view !== 'home'; drawFlow(); drawMail();
  for (const v of ['svc', 'home', 'flow', 'asset', 'set', 'page']) $(`v-${v}`).hidden = v !== view;
  document.querySelectorAll('[data-view]').forEach((b) => (b.dataset.view === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));

  $('trio').replaceChildren(...[['使ったお金', yen(D.total)], ['収入', yen(D.incomeTotal)], ['収支', `${D.net > 0 ? '+' : ''}${yen(D.net)}`],
    ].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { className: tone(b), textContent: b }))));
  $('diff').hidden = D.pace === null; $('diff').textContent = `生活費 いつもより ${D.pace > 0 ? '+' : ''}${yen(D.pace)}`;
  drawPie();
  bars($('months'), D.months.map((m) => ({ name: `${m.month.slice(0, 4)}/${Number(m.month.slice(5))}`, value: m.total, key: m.month })), (_, r) => open({ month: r.key }));
  const cardLines = () => D.cards.map((c) => line(c.name, c.next ? (c.late ? '銀行の残高が古いよ' : `${md(c.next)}ごろ引き落とし`) : '', yen(-c.total || 0), () => open({ card: c.id }), 'go'));
  const head = (name, sum) => el('p', { className: 'mhead' }, el('b', { textContent: name }), ...(sum === undefined ? [] : [el('span', { textContent: yen(sum) })])), wallets = D.accounts.filter((a) => a.type !== 'card');
  $('accs').replaceChildren(...wallets.map((a) => line(a.name, '', a.balance === null ? '未入力' : yen(a.balance), () => open({ acc: a.id }), 'go')), ...D.cards.map((c) => line(c.name, '', yen(-c.total || 0), () => open({ card: c.id }), 'go')));
  $('assetTotal').textContent = D.assets === null ? '—' : yen(D.assets);
  $('lentBox').hidden = !D.lents.length; const owed = D.lents.reduce((n, t) => n + t.owed, 0);
  $('lents').replaceChildren(...(D.lents.length > 1 ? [head('合計', owed)] : []), ...D.lents.map((t) => line(shop(t), small(md(t.date), t.who, t.owed < t.lent && `${yen(t.lent)}のうち`, t.near.some((x) => Date.parse(x.date) - Date.parse(t.date) <= D.near * 86400000 && Math.abs(x.amount - t.owed) <= Math.max(100, Math.round(t.owed / 10))) && 'もう返ってきてるかも'), yen(t.owed), () => backForm(t), 'go')));
  $('assets').replaceChildren(...[['bank', '銀行'], ['invest', '証券'], ['pay', '電子マネー'], ['cash', '現金']].flatMap(([type, name]) => {
    const l = wallets.filter((a) => a.type === type), has = l.filter((a) => a.balance !== null); if (!l.length) return [];
    return [head(name, has.length > 1 ? has.reduce((n, a) => n + a.balance, 0) : undefined), ...l.map((a) => accLine(a)), ...(type === 'invest' ? investLine() : [])];
  }), head('クレジットカード使用分', D.cards.length > 1 ? -D.cards.reduce((n, c) => n + c.total, 0) || 0 : undefined), ...cardLines());

  drawQuick();
  $('shopBox').hidden = view !== 'flow' || !D.unknown.length;
  $('shops').replaceChildren(...D.unknown.slice(0, 5).map((s) => { const sel = el('button', { type: 'button', className: 'choose', ariaLabel: `${s.name}の分類を選ぶ`, ariaHasPopup: 'dialog', textContent: '選んでね ›', onclick: () => openCats({ title: s.name, move: s.from && { id: s.bank, src: s.from }, done: (category) => act('/api/category', { id: s.id, category }) }) });
    return el('div', { className: 'line' }, el('button', { type: 'button', className: 'peek', ariaLabel: `${s.name}の履歴を見る`, onclick: () => open({ shop: s.name }) }, el('span', { textContent: s.name }), el('small', { textContent: `${s.count}件・${yen(s.total)} ›` })), sel); }), ...(D.unknown.length > 5 ? [none(`ほか${D.unknown.length - 5}つ`)] : []));
  $('shopN').textContent = D.unknown.length; $('sameN').textContent = D.same.length;
  $('copyShops').hidden = !copyNames().length;
  $('sameBox').hidden = view !== 'flow' || !D.same.length;
  $('same').replaceChildren(...D.same.map((t) => el('li', {},
    el('span', { textContent: `${yen(t.amount)}: ${md(t.date)} ${t.merchant || '(名前なし)'} と ${md(t.maybeSame.date)} ${t.maybeSame.merchant || '(名前なし)'}${t.maybeSame.amount === t.amount ? '' : `(${yen(t.maybeSame.amount)})`}` }),
    el('button', { textContent: '同じもの', onclick: () => act('/api/same', { id: t.id, same: true }) }), el('button', { textContent: '別のもの', onclick: () => act('/api/same', { id: t.id, same: false }) }))));

  if (!$('settings').contains(document.activeElement)) { $('budget').value = st.foodBudget.toLocaleString('ja-JP'); $('eatOut').checked = st.includeEatingOut; }
  $('recs').replaceChildren(...(D.recs.length ? D.recs.map((r) => line(r.name, `毎月${r.day}日・${catName(r.category)}・${accName(r.src) || '口座なし'}`, yen(r.amount), () => recForm(r))) : [none('なし')]));
  if (document.activeElement !== $('buyDay')) $('buyDay').replaceChildren(...dayOpts()); $('planless').hidden = !D.planless; if (D.planless && !told) { told = true; $('fundFold').open = true; } $('recN').textContent = D.recs.length ? `${D.recs.length}件` : '';
  const auto = D.accounts.some((a) => a.id === 'rakutensec' && a.auto), funds = D.funds.filter((f) => !(auto && f.guess));
  $('funds').replaceChildren(...(funds.length ? funds.map((f) => line(f.name, f.nav ? `${f.units.toLocaleString('ja-JP')}口・${md(f.date)}の値段 ${yen(f.nav)}` : `${f.units.toLocaleString('ja-JP')}口`, f.nav ? yen(f.value) : '—', () => fundForm(f))) : [none('なし')]));
  $('inset').replaceChildren(...D.income.map((c) => { const lock = c === D.restIncome, r = line(c, '', '', lock ? null : () => inForm(c), lock ? '' : 'go'); r.dataset.sort = c; return lock ? r : swipe(r, () => confirm(inAsk(c)) && act('/api/income/delete', { name: c })); }));
  $('catset').replaceChildren(...D.categories.filter((c) => c !== MOVES || D.movesUsed).map((c) => { const r = c === '未分類' ? line(c, '', '') : line(c, D.subs[c].join('、'), '', () => catForm(c), 'go'); if (c !== '未分類') r.dataset.sort = c; return c === '未分類' || D.locked.includes(c) ? r : swipe(r, () => confirm(catAsk(c)) && act('/api/category/delete', { name: c })); }));
  $('rules').replaceChildren(...D.moves.map((m) => el('div', { className: 'line' }, el('span', { textContent: `${m.name} → ${moveName(m.to)}` }), el('button', { className: 'del', textContent: '忘れる', onclick: () => act('/api/move/forget', { key: m.key }) }))), ...D.inRules.map((r) => el('div', { className: 'line' }, el('span', { textContent: `${r.name} → ${r.category}(収入)` }), el('button', { className: 'del', textContent: '忘れる', onclick: () => act('/api/income/forget', { merchant: r.merchant }) }))), ...(D.rules.length ? D.rules.map((r) => el('div', { className: 'line' }, el('span', { textContent: `${r.name} → ${catName(r.category)}` }), el('button', { className: 'del', textContent: '忘れる', onclick: () => act('/api/rule/delete', { merchant: r.merchant }) }))) : D.moves.length || D.inRules.length ? [] : [none('なし')]));
  $('log').replaceChildren(...(D.log.length ? D.log.map((l) => el('li', { className: l.ok ? '' : 'bad', textContent: `${l.at} ${l.ok ? '' : '⚠ '}${l.text}` })) : [el('li', { className: 'note', textContent: 'なし' })]));
}
// 使ったお金を大カテゴリごとに円グラフで。大きい6つに色をつけて、残りは灰色の「ほか」にまとめる。押すと、まん中にその分が出る
let slice = '';
function drawPie() {
  const list = D.months.at(-1).cats, plus = list.filter((c) => c.total > 0), sum = plus.reduce((n, c) => n + c.total, 0), top = plus.slice(0, 6), rest = plus.slice(6);
  const color = slots(top.map((c) => c.name), !rest.length), parts = [...top.map((c, i) => ({ ...c, cls: `s${color[i]}` })), ...(rest.length ? [{ name: 'ほか', total: rest.reduce((n, c) => n + c.total, 0), cls: 's0', rest: true }] : [])];
  const pct = (n) => (sum && n > 0 ? (n / sum < 0.01 ? '1%未満' : `${Math.round(n / sum * 100)}%`) : ''), ns = 'http://www.w3.org/2000/svg', svgEl = (tag, o, ...kids) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); e.append(...kids); return e; };
  $('pieBox').hidden = !sum; if (!parts.some((p) => p.name === slice)) slice = '';
  if (sum) {
    let at = 0; const gap = parts.length > 1 ? 0.5 : 0, arcs = [], marks = [];
    for (const p of parts) {
      const w = p.total / sum * 100, a = (at + w / 2) / 50 * Math.PI, c = svgEl('circle', { class: `arc ${p.cls}`, cx: 100, cy: 100, r: 76, pathLength: 100, 'stroke-dasharray': `${Math.max(0.3, w - gap)} 100`, 'stroke-dashoffset': -at, transform: 'rotate(-90 100 100)' });
      c.dataset.name = p.name; c.onclick = () => { slice = slice === p.name ? '' : p.name; show(); }; arcs.push(c); at += w;
      if (w >= 7 && !p.rest) { const i = icon(p.name); i.removeAttribute('stroke'); for (const [k, v] of Object.entries({ class: `mark ${p.cls}`, x: 100 + 76 * Math.sin(a) - 11, y: 100 - 76 * Math.cos(a) - 11, width: 22, height: 22 })) i.setAttribute(k, v); marks.push(i); }
    }
    const show = () => {
      const p = parts.find((x) => x.name === slice); for (const c of arcs) c.classList.toggle('dim', Boolean(p) && c.dataset.name !== slice);
      $('pieMid').replaceChildren(el('small', { textContent: p ? p.name : '使ったお金' }), el('b', { textContent: yen(p ? p.total : D.total) }), ...(p ? [el('small', { textContent: pct(p.total) })] : []));
    };
    $('pie').replaceChildren(svgEl('svg', { viewBox: '0 0 200 200', role: 'img', 'aria-label': `使ったお金の内わけ。${parts.map((p) => `${p.name} ${pct(p.total)}`).join('、')}` }, ...arcs, ...marks), $('pieMid')); show();
  }
  $('cats').replaceChildren(...(list.length ? list.map((c) => {
    const i = icon(c.name), r = line(c.name, small(pct(c.total), `${c.count}件`), yen(c.total), () => open({ month, cat: c.name }), 'go'); i.removeAttribute('stroke');
    r.prepend(el('span', { className: `dot-ic ${parts.find((p) => p.name === c.name)?.cls || 's0'}` }, i)); return r;
  }) : [none('記録なし')]));
}
// 記録のしぼりこみ。大カテゴリだけでも、小カテゴリまででも選べる
const NAMES = { '': 'すべて', '@move': '振替' };
function drawOnly() {
  for (const x of $('sides').children) { x.ariaPressed = String(x.dataset.side === side); x.onclick = () => { if (side === x.dataset.side) return; side = x.dataset.side; only = ''; load(true); }; }
  const [b, s] = only.split('/'); if (!(only in NAMES) && !(side === 'in' ? D.income.includes(only) : D.categories.includes(b) && (s === undefined || D.subs[b].includes(s)))) { only = ''; load(true); } // 消したり名前を変えたりした分類
  const name = NAMES[only] ?? catName(only); $('fc').replaceChildren(el('span', { textContent: NAMES[only] ?? (s || b) })); $('fc').ariaLabel = `分類でしぼる。今は${name}`; $('fc').classList.toggle('on', Boolean(only));
}
let told = false; // 積立の知らせで、1回だけ開いておく
// 収支の中の切りかえ(記録・分類・月ごと)
let flow = 'list';
function drawFlow() { for (const b of $('flowTabs').children) { const on = b.dataset.flow === flow; b.ariaPressed = String(on); $(`f-${b.dataset.flow}`).hidden = !on; b.onclick = async () => { flow = b.dataset.flow; if (flow === 'cal') { drawCal(); drawDay(await dayList()); } drawFlow(); }; } if (flow === 'cal') drawCal(); drawOnly(); }
// 画面を切りかえる。iPhoneの「戻る」の動きでも帰れるように、ブラウザの履歴に1つずつ足す(y=戻ったときの位置)
async function open(to) {
  to.from = view === 'page' ? page.from : view; page = to; // from: 戻ったときに出す画面
  history.replaceState({ ...history.state, y: scrollY }, ''); history.pushState({ page: to }, '');
  accLimit = 50; view = 'page'; await load(true); scrollTo(0, 0); $('back').focus({ preventScroll: true });
}
$('back').onclick = () => history.back();
addEventListener('popstate', async (e) => {
  if (!D) return; if ($('dlg').open) $('dlg').close();
  if (e.state?.page && !e.state.page.banks) { page = e.state.page; view = 'page'; } else if (view === 'page') view = page.from || 'home'; else return;
  await load(true); scrollTo(0, e.state?.y || 0);
});
const jpMonth = (m) => `${m.slice(0, 4)}年${Number(m.slice(5))}月`;
const shop = (t) => t.merchant || (t.status === '速報' ? '(お店の名前待ち)' : '(名前なし)');
function drawPage() {
  const put = (title, amount, sub, head, rows) => { $('pTitle').textContent = title; $('pAmount').textContent = amount; $('pSub').textContent = sub; $('pHead').textContent = head; $('pItems').replaceChildren(...rows); };
  $('pEdit').hidden = !(page.acc || page.shop) || Boolean(page.fund);
  if (page.shop) return drawShop(put);
  if (page.fund) return drawFund(put);
  if (page.card) return drawCard(put);
  if (page.acc) return drawAcc(put);
  const m = D.months.find((x) => x.month === page.month) || { total: 0, cats: [] };
  if (!page.cat) {
    return put(`${jpMonth(page.month)}の支出`, yen(m.total), '', '分類ごと', m.cats.length ? m.cats.map((c) => line(c.name, small(`${c.count}件`, m.total > 0 && c.total > 0 && `${Math.round(c.total / m.total * 100)}%`), yen(c.total), () => open({ month: page.month, cat: c.name }), 'go')) : [none('記録なし')]);
  }
  const top = m.cats.find((c) => c.name === page.cat.split('/')[0]), sub = page.cat.includes('/'), cur = sub ? top?.subs.find((c) => c.name === page.cat) : top;
  const parts = !sub && top && (top.subs.length > 1 || !top.subs[0].name.endsWith('/')) ? [...top.subs.map((c) => line(c.name.split('/')[1] || '小カテゴリなし', small(`${c.count}件`, top.total > 0 && c.total > 0 && `${Math.round(c.total / top.total * 100)}%`), yen(c.total), () => open({ month: page.month, cat: c.name }), 'go')), el('h2', { textContent: '使った記録' })] : [];
  put(catName(page.cat), yen(cur?.total || 0), small(jpMonth(page.month), `${more.count}件`), parts.length ? '小カテゴリごと' : '使った記録', [...parts,
    ...(more.count ? more.items.map((t) => txSwipe(t, line(shop(t), small(md(t.date), !sub && t.category.split('/')[1], accName(t.src), CANCELS[t.cancel], lentText(t), t.memo), spent(t.own), () => txForm(t)))) : [none('記録なし')]),
    ...(more.count > more.items.length ? [none(`新しい${more.items.length}件だけ`)] : [])]);
}
function drawCard(put) {
  const sel = el('select', { onchange: () => { const id = sel.value; sel.blur(); act('/api/paybank', { card: page.card, id }); } }, ...options(D.accounts.filter((a) => a.type === 'bank').map((a) => [a.id, a.name]), more.bank));
  const rows = more.bills.flatMap((b) => [el('p', { className: 'mhead' }, el('b', { textContent: `${md(b.date)}ごろ引き落とし` }), el('span', { className: tone(spent(b.total)), textContent: spent(b.total) })),
    ...(b.late ? [none(`${accName(more.bank)}の残高が古いよ`)] : []),
    ...b.items.map((t) => line(shop(t), small(md(t.date), accName(t.src || t.dst), t.kind === 'move' ? (accName(t.dst) ? `${accName(t.dst)}へ` : '振替') : catName(t.category), CANCELS[t.cancel], t.memo), spent(t.kind === 'in' ? -t.amount : t.amount), () => txForm(t)))]);
  put(`${accName(page.card)}の使用分`, yen(-more.total || 0), '', '引き落とし', [field('引き落としの口座', sel), ...(rows.length ? rows : [none('なし')])]);
}
// 証券で、残高に足していない(足した)分の下に出す行
function extraRow(a, t) {
  const plus = t.delta > 0, set = (on) => act('/api/extra', { account: a.id, id: t.id, on });
  const [text, label, on] = { before: ['残高に入れてない', plus ? '残高に足す' : '残高から引く', true], on: [plus ? '残高に足したよ' : '残高から引いたよ', '戻す', false], done: ['残高に入ってるよ', '', false] }[t.extra];
  return el('p', { className: 'extra' }, el('span', { textContent: text }), ...(label ? [el('button', { type: 'button', textContent: label, ariaLabel: `${md(t.day)} ${yen(Math.abs(t.delta))} ${label}`, onclick: () => set(on) })] : []));
}
const LIKE = '値段は推定';
// カード積立で買う日。1日・8日・12日は、楽天証券の「履歴」の約定日と見くらべて選べるように書く
const DAYS = [['1', '1日(約定は2日ごろ)'], ['8', '8日(約定は9日ごろ)'], ['12', '12日(約定は13日ごろ)']];
const dayOpts = () => options([['', D.buyDay ? '自動' : `自動(${D.day}日)`], ...DAYS, ...Array.from({ length: 28 }, (_, i) => String(i + 1)).filter((d) => !DAYS.some((x) => x[0] === d)).map((d) => [d, `${d}日`])], String(D.buyDay || ''));
const setDay = (sel) => { const v = sel.value; sel.blur(); act('/api/buyday', { day: v ? Number(v) : null }); };
function fundRows() {
  const own = D.funds.filter((f) => f.lots.length), done = own.filter((f) => f.gain !== null);
  const auto = D.accounts.some((a) => a.id === 'rakutensec' && a.auto), sel = el('select', { onchange: () => { const name = sel.value; sel.blur(); act('/api/tsumi', { name }); } }, ...options(D.tsumiList.map((n) => [n, n]), D.tsumi));
  const wait = D.spots.filter((s) => !s.done && !s.inCsv), write = el('div', { className: 'row' }, el('button', { type: 'button', className: 'pri', textContent: '買った投信を書き込む', onclick: () => spotForm() }));
  const pick = auto && D.funds.some((f) => f.guess && f.name === D.tsumi) ? [field('カードで積み立ててる投信', sel), field('積立で買う日', el('select', { onchange: (e) => setDay(e.target) }, ...dayOpts()))] : [];
  pick.unshift(write); pick.push(...wait.map((s) => line(s.name, `${md(s.date)}に買った・${s.trade > D.today ? `${md(s.trade)}に約定の予定` : `${md(s.trade)}約定(予測)・値段待ち`}`, yen(s.yen), () => spotForm(s), 'go')));
  if (pick.length > 1 && !own.length) return [...pick, none('値段待ち'), el('h2', { textContent: '入出金' })];
  if (!own.length) return [write, none('なし'), el('h2', { textContent: '入出金' })];
  const cost = done.reduce((n, f) => n + f.cost, 0), g = done.reduce((n, f) => n + f.gain, 0);
  return [...pick, ...own.map((f) => line(f.name, small(`払った額 ${yen(f.cost)}`, `${f.lots.length}回`), f.nav ? yen(f.value) : '—', () => open({ acc: 'rakutensec', fund: f.id }), 'go', gainTag(f.gain, f.cost))),
    ...(done.length > 1 ? [line('投信の合計', `払った額 ${yen(cost)}`, yen(cost + g), null, 'sum', gainTag(g, cost))] : []), el('h2', { textContent: '入出金' })];
}
function drawFund(put) {
  const f = D.funds.find((x) => x.id === page.fund); if (!f) return put('投信', '', 'この投信はもうないよ。', '', []);
  put(f.name, f.nav ? yen(f.value) : '値段はまだ', small(f.gain !== null ? `評価損益 ${gainText(f.gain, f.cost)}` : '', `払った額 ${yen(f.cost)}`, f.nav && `${md(f.date)}の値段 ${yen(f.nav)}(1万口)`, f.like && LIKE), '買った記録(約定日ごと)', [
    ...(f.fit ? [] : [none('口数が合ってないよ。取引履歴のCSV(期間は「すべて」)を入れ直してね。')]),
    ...f.lots.map((x) => line(`${x.date.replaceAll('-', '/')} 約定${f.guess || x.spot || x.paid ? '(予測)' : ''}`, small(x.paid && `${md(x.paid)}にカード払い`, x.bought && `${md(x.bought)}に買った`, `買った値段 ${yen(x.nav)}`, `${x.units.toLocaleString('ja-JP')}口`, `払った額 ${yen(x.yen)}`), x.value === null ? '—' : yen(x.value), x.spot ? () => spotForm(D.spots.find((s) => s.id === x.spot)) : null, x.spot ? 'go' : '', gainTag(x.gain, x.yen)))]);
}
function drawShop(put) {
  const rows = [], t0 = more.items.find((t) => t.category === '未分類') || more.items[0]; let mo = '';
  $('pEdit').hidden = !t0; $('pEdit').textContent = '分類を選ぶ'; $('pEdit').onclick = () => openCats({ value: t0.category, title: page.shop, move: moveOf(t0), done: (category) => act('/api/category', { id: t0.id, category }) });
  for (const t of more.items) {
    if (t.date.slice(0, 7) !== mo) { mo = t.date.slice(0, 7); rows.push(el('p', { className: 'mhead' }, el('b', { textContent: jpMonth(mo) }), el('span', { textContent: yen(more.months[mo]) }))); }
    rows.push(txSwipe(t, line(shop(t), small(md(t.date), catName(t.category), accName(t.src), CANCELS[t.cancel], lentText(t), t.memo), spent(t.own), () => txForm(t))));
  }
  if (more.count > more.items.length) rows.push(none(`新しい${more.items.length}件だけ`));
  put(page.shop, yen(more.total), `今までに${more.count}件`, '今までの履歴', rows.length ? rows : [none('記録なし')]);
}
function drawAcc(put) {
  const a = D.accounts.find((x) => x.id === page.acc), rows = []; let mo = '';
  $('pEdit').textContent = a.balance === null || (a.auto && a.type !== 'pay') ? '残高を入れる' : '残高を直す'; $('pEdit').onclick = () => accForm(a);
  for (const t of more.items) {
    if (t.day.slice(0, 7) !== mo) { mo = t.day.slice(0, 7); const s = more.months[mo]; rows.push(el('p', { className: 'mhead' }, el('b', { textContent: jpMonth(mo) }), el('span', { textContent: `入 ${yen(s.in)}・出 ${yen(s.out)}` }))); }
    const other = accName(t.src === a.id ? t.dst : t.src);
    const what = t.back ? `割り勘の振替・${backText(t)}` : t.kind === 'move' ? (other ? `${other}${t.delta < 0 ? 'へ' : 'から'}` : '振替') : catName(t.category);
    rows.push(line(shop(t), small(t.day === t.date || a.id !== 'rakutensec' || t.src !== 'card' ? md(t.day) : `${md(t.date)}にカード払い → ${md(t.day)}約定`, what, t.plan && `${md(t.plan)}ごろに買う予定`, CANCELS[t.cancel], t.memo), signed(t.delta), () => txForm(t)));
    if (t.extra) rows.push(extraRow(a, t));
  }
  if (!rows.length) rows.push(none('なし'));
  if (more.count > more.items.length) rows.push(el('button', { type: 'button', textContent: `もっと見る(あと${more.count - more.items.length}件)`, onclick: () => { accLimit += 100; load(true); } }));
  put(a.name, a.balance === null ? '未入力' : yen(a.balance), a.balance === null || a.type !== 'invest' ? '' : a.auto ? small(a.gain !== null && `評価損益 ${gainText(a.gain, manyInvest() ? 0 : D.invest.cost)}`, plan(a)) : small(plan(a), a.gain !== null && `評価損益 ${gainText(a.gain, manyInvest() ? 0 : D.invest.cost)}`, ''), a.id === 'rakutensec' ? '投信の損益' : '入出金', a.id === 'rakutensec' ? [...fundRows(), ...rows] : rows);
}
// 返ってきた分は、払った口座から入った口座への振替として見せる。カードの使用分は払った全額のままなので、記録の中身(src)は空のまま
const backText = (t) => (t.from && t.from !== t.dst ? `${accName(t.from) || '?'} → ${accName(t.dst) || '?'}` : `${accName(t.dst) || '口座なし'}に戻った分`);
const lentText = (t) => t.lent > 0 && '割り勘';
const CANCELS = { refund: 'キャンセル・返金', part: '一部キャンセルずみ', all: 'キャンセルずみ' };
function drawList({ count, items }) {
  const all = Boolean($('q').value.trim());
  $('count').textContent = all || only || count > items.length ? `${only ? `${NAMES[only] ?? catName(only)}・` : ''}${all ? '全部の月から' : ''}${count}件${count > items.length ? `(新しい${items.length}件を表示)` : ''}` : '';
  $('empty').hidden = count > 0;
  $('items').replaceChildren(...recRows(items, all));
}
// 記録の行。日が変わるところに日付を出す(one: 1日分だけのときは出さない)
const wday = (d) => '日月火水木金土'[new Date(`${d}T00:00`).getDay()];
function recRows(items, all, one) {
  let day = '';
  return items.flatMap((t) => {
    const name = shop(t), move = t.kind === 'move', head = one || t.date === day ? [] : [el('p', { className: 'mhead', textContent: `${all ? t.date.replaceAll('-', '/') : md(t.date)}(${wday(t.date)})` })]; day = t.date;
    // 左の絵を押すと分類、ほかを押すと記録を直す
    const pic = t.category === '未分類' ? el('b', { textContent: '？' }) : icon(move ? MOVES : t.category.split('/')[0]);
    const cat = move ? el('span', { className: 'ic' }, pic) : el('button', { type: 'button', className: 'ic', ariaLabel: `${name}の分類、${catName(t.category)}。変える`, ariaHasPopup: 'dialog', onclick: () => openCats({ value: t.category, title: name, ...(t.kind === 'in' ? { income: true } : { move: moveOf(t) }), done: (category) => act('/api/category', { id: t.id, category }) }) }, pic);
    const where = t.back ? backText(t) : move ? `${accName(t.src) || '?'} → ${accName(t.dst) || '?'}` : accName(t.kind === 'in' ? t.dst : t.src);
    return [...head, txSwipe(t, el('div', { className: 'rec' }, cat, line(name, small(t.back ? '割り勘の振替' : move ? '振替' : catName(t.category), where, t.status === '速報' && '速報', CANCELS[t.cancel], lentText(t), t.lent && t.who, t.memo), t.kind === 'out' ? spent(t.own) : t.kind === 'in' ? signed(t.amount) : yen(t.amount), () => txForm(t))))];
  });
}

// ---- カレンダー ----
const dayList = async () => (calDay ? api(`/api/search?${new URLSearchParams({ day: calDay, noBill: 1 })}`) : { items: [] });
const tiny = (n) => (n > 0 ? '+' : '') + (Math.abs(n) < 100000 ? n.toLocaleString('ja-JP') : `${Math.round(n / 1000) / 10}万`).replace('-', '−'); // せまいマスに入る形
function drawCal() {
  const [y, m] = month.split('-').map(Number), size = new Date(y, m, 0).getDate(), blank = new Date(y, m - 1, 1).getDay();
  $('cal').replaceChildren(...[...'日月火水木金土'].map((w) => el('span', { className: 'w', textContent: w })), ...Array.from({ length: size }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`, v = D.days[date] || { out: 0, in: 0 };
    const b = el('button', { type: 'button', ariaPressed: String(date === calDay), ariaLabel: small(`${md(date)}(${wday(date)})`, v.out && `支出${spent(v.out)}`, v.in && `収入${signed(v.in)}`), onclick: async () => {
      calDay = date; for (const x of $('cal').querySelectorAll('button')) x.ariaPressed = String(x === b); drawDay(await dayList());
    } }, el('b', { textContent: i + 1 }), ...[v.out ? tiny(-v.out) : '', v.in ? tiny(v.in) : ''].map((n) => el('small', { className: tone(n), textContent: n })));
    if (date === D.today) b.setAttribute('aria-current', 'date'); if (!i) b.style.gridColumnStart = blank + 1; return b;
  }));
}
function drawDay({ items }) {
  const v = D.days[calDay] || { out: 0, in: 0 }; $('dayBox').hidden = !calDay; if (!calDay) return;
  $('dayBox').replaceChildren(el('p', { className: 'mhead' }, el('b', { textContent: `${md(calDay)}(${wday(calDay)})` }), el('span', {}, ...[v.out && ['支出', spent(v.out)], v.in && ['収入', signed(v.in)]].filter(Boolean).flatMap(([k, n], i) => [`${i ? '・' : ''}${k} `, el('span', { className: tone(n), textContent: n })]))), ...(items.length ? recRows(items, false, true) : [none('記録なし')]));
}

const txAsk = (t) => `${md(t.date)} ${shop(t)} ${yen(t.amount)} を削除する？元に戻せないよ。`;
const txSwipe = (t, r) => swipe(r, () => confirm(txAsk(t)) && act('/api/delete', { id: t.id })); // 記録を左にスワイプで消す

// ---- 入力画面 ----
const dlg = $('dlg'), form = $('form');
const field = (label, input) => el('label', {}, label, input);
const input = (value = '', props = {}) => el('input', { value, autocomplete: 'off', ...props });
const amountInput = (v) => input(v === null || v === undefined ? '' : v.toLocaleString('ja-JP'), { inputMode: 'numeric', className: 'amt' });
function openForm(title, fields, save, remove, extra, after, back) { // after=保存したあとに出す画面、back=「やめる」でも after に戻る
  const err = el('p', { className: 'bad', role: 'alert' });
  const send = async (path, data) => { try { await api(path, data); $('error').hidden = true; if (after) { await load(true); after(); return; } dlg.close(); await load(true); } catch (e) { err.textContent = e.message; } };
  const h = el('h2', { id: 'dt', textContent: title, tabIndex: -1, autofocus: fields.length > 1 }); // 開いただけで名前の入力にならないように、題名を選んでおく
  form.replaceChildren(h, ...fields, ...(extra ? [el('button', { type: 'button', textContent: extra.label, onclick: () => (extra.go ? extra.go() : confirm(extra.ask) && send(extra.path, extra.data)) })] : []), err, el('div', { className: 'foot' },
    el('button', { type: 'button', textContent: 'やめる', onclick: () => (back ? after() : dlg.close()) }), el('button', { className: 'pri', textContent: '保存' })),
    // 「やめる」と押しまちがえないように、右上に置く(style.css)。並びは最後にして、開いたときに選ばれないようにする
    ...(remove ? [el('button', { type: 'button', className: 'del drop', textContent: '削除', ariaLabel: `${title}を削除`, onclick: () => confirm(remove.ask) && send(remove.path, remove.data) })] : []));
  form.onsubmit = (e) => { e.preventDefault(); send(...save()); };
  if (!dlg.open) dlg.showModal(); (fields.length > 1 ? h : form.querySelector('input:enabled') || h).focus(); dlg.scrollTop = 0;
}
const num = (i) => { const n = toInt(i.value); return Number.isNaN(n) ? null : n; };

function txForm(t) {
  let kind = t?.kind || 'out';
  const back = t?.amount < 0; // キャンセル・返金。iPhoneの数字キーにマイナスがないので、プラスで見せて保存で戻す
  const amount = amountInput(back ? -t.amount : t?.amount), name = input(t?.merchant), memo = input(t?.memo), cat = el('select'), src = el('select', {}, ...accOpts(t?.src)), dst = el('select', {}, ...accOpts(t?.dst));
  const date = input(t?.date || (month === D.today.slice(0, 7) ? D.today : `${month}-01`), { type: 'date' });
  const [fc, fs, fd] = [field('分類', cat), field('出どころの口座', src), field('入り先の口座', dst)];
  const seg = [['out', '支出'], ['in', '収入'], ['move', '振替']].map(([k, n]) => el('button', { type: 'button', textContent: n, onclick: () => pick(k) }));
  const split = back ? null : makeSplit(amount, (n, i, unit) => field(n === 'もらう' ? '返してもらう金額(円)' : n === 'だれ' ? 'だれから' : n, i), t);
  const pick = (k) => {
    kind = k; seg.forEach((b, i) => { b.ariaPressed = String(['out', 'in', 'move'][i] === k); });
    fc.hidden = k === 'move'; fs.hidden = k === 'in' || Boolean(t?.back && k === 'move'); fd.hidden = k === 'out'; split?.rows.forEach((r, i) => { r.classList.toggle('off', k !== 'out'); }); if (!t) src.value = k === 'out' ? cashId() : '';
    { const v = t?.kind === k ? t.category : k === 'in' ? D.restIncome : '食費'; cat.replaceChildren(...(k === 'in' ? options(D.income.map((c) => [c, c]), v) : catOptions(v))); }
  };
  pick(kind);
  const value = () => { const n = num(amount); return back && n !== null ? -Math.abs(n) : n; };
  openForm(back ? 'キャンセル・返金を直す' : t ? '記録を直す' : '入力する', [...(back ? [] : [el('div', { className: 'seg' }, ...seg)]), field(back ? '返ってきた金額(円)' : '金額(円)', amount), field('お店・内容', name), fc, fs, fd, ...(split?.rows || []), ...(t?.gots?.length ? [el('div', {}, el('b', { className: 'small', textContent: '返ってきた分' }), ...t.gots.map((x) => Object.assign(line(shop(x), small(md(x.date), accName(x.dst)), yen(x.amount), () => txForm(x), 'go'), { type: 'button' })))] : []), field('日付', date), field('メモ', memo)],
    () => [t ? '/api/update' : '/api/add', { id: t?.id, kind, amount: value(), merchant: name.value, memo: memo.value, category: cat.value, src: src.value, dst: dst.value, date: date.value, ...(split && kind === 'out' && split.value()) }],
    t && { ask: txAsk(t), path: '/api/delete', data: { id: t.id } },
    (t?.canCancel && { label: 'キャンセルになった', ask: `${md(t.date)} ${t.merchant} ${yen(t.amount)} をキャンセルにする？`, path: '/api/cancel', data: { id: t.id } }) || (t?.joined > 0 && { label: `${t.joined}件に戻す`, ask: `元の${t.joined}件に戻す？`, path: '/api/move/split', data: { id: t.id } })
    || (t?.canUnback && { label: '割り勘の分じゃない', ask: 'ふつうの収入に戻す？', path: '/api/lent/undo', data: { id: t.id } })
    || (((t?.kind === 'in' && D.splits) || t?.canLink) && { label: t.canLink ? '同じ入金を選ぶ' : '割り勘で返ってきた分にする', go: () => linkForm(t) }));
}
// 日付が離れていても、自分で「同じお金」を選んで1つにまとめる
async function linkForm(t) {
  let list; try { list = await api(`/api/lent/matches?${new URLSearchParams({ id: t.id })}`); } catch (e) { return fail(e); }
  if (!list.length) return alert(t.canLink ? '同じになりそうな入金は入ってないよ。' : '合いそうな割り勘はないよ。');
  const sel = el('select', {}, ...options(list.map((x) => [String(x.id), `${x.date.replaceAll('-', '/')} ${x.name || '(名前なし)'}${x.who ? `・${x.who}` : ''} ${x.type === 'lent' ? '残り' : ''}${yen(x.amount)}`]), String(list[0].id)));
  openForm('同じお金を選ぶ', [none(`${md(t.date)} ${shop(t)} ${yen(t.amount)}`), field('これと同じ', sel)], () => ['/api/lent/link', { id: t.id, to: Number(sel.value) }]);
}
function accForm(a) {
  const card = a?.type === 'card', name = input(a?.name), ahead = a?.id === 'rakutensec' && !a.auto && D.pending ? D.pending.amount : 0, bal = amountInput(a && a.balance !== null && !a.auto ? (card ? -a.balance : a.balance - ahead) : null);
  const type = el('select', {}, ...options([['bank', '銀行'], ['pay', '電子マネー'], ['cash', '現金'], ['invest', '証券']]));
  if (a?.id === 'rakutensec' || a?.type === 'pay') bal.placeholder = '空なら記録から計算';
  const gain = amountInput(a && a.gain !== null ? Math.abs(a.gain) : null), sign = el('select', { ariaLabel: 'プラスかマイナスか' }, ...options([['1', 'プラス'], ['-1', 'マイナス']], a?.gain < 0 ? '-1' : '1')); // iPhoneの数字キーにマイナスがないので選ぶ形
  const gainBox = el('div', { className: 'gain' }, field('今のプラスマイナス', sign), field('その金額(円)', gain));
  (type.onchange = () => { gainBox.hidden = (a ? a.type : type.value) !== 'invest'; })();
  openForm(a ? a.name : '口座を追加', [field('名前', name), ...(a ? [] : [field('種類', type)]), field(card ? 'まだ引き落とされてない金額(円)' : a ? '今の残高(円)' : '今の残高(円)', bal), gainBox,
    ...(a?.id === 'rakutensec' && D.pending ? [none(`これから買う${yen(D.pending.amount)}は入れないでね`)] : [])],
  () => ['/api/account/save', { id: a?.id, name: name.value, type: type.value, balance: bal.value.trim() ? toInt(bal.value) : null, gain: gainBox.hidden || !gain.value.trim() ? null : toInt(gain.value) * Number(sign.value) || 0 }],
  a && !a.builtin && { ask: `${a.name}を削除する？記録は残るよ。`, path: '/api/account/delete', data: { id: a.id } });
}
// カード以外で好きに買った投信。買った日を入れると、約定日を予測して値段と損益を計算する
function spotForm(s) {
  const name = el('select', {}, ...options([...new Set([...D.spotNames, ...(s ? [s.name] : [])])].map((n) => [n, n]), s?.name)), amount = amountInput(s?.yen), date = input(s?.date || D.today, { type: 'date', max: D.today });
  const late = input('', { type: 'checkbox', checked: Boolean(s?.late) }), src = el('select', {}, ...options([...D.accounts.filter((a) => a.type === 'bank').map((a) => [a.id, a.name]), ['', 'ほかの所(楽天証券の残高に足す)'], ['inside', '楽天証券の残高にもう入ってるお金']], s ? s.src : 'rakuten'));
  const say = el('p', { className: 'note', role: 'status' });
  const show = async () => { try { const p = await api('/api/predict', { name: name.value, date: date.value, late: late.checked }); say.textContent = `約定日の予測: ${p.trade.replaceAll('-', '/')}${p.order !== date.value ? `(${md(p.order)}の注文)` : ''}`; } catch { say.textContent = ''; } };
  name.onchange = date.onchange = late.onchange = show; show();
  openForm(s ? '買った投信を直す' : '買った投信を書き込む', [field('投信', name), field('買った金額(円)', amount), field('買った日', date), el('label', { className: 'check' }, late, '15:30をすぎてから注文した'), field('お金の出どころ', src), say],
    () => ['/api/spot/save', { id: s?.id, name: name.value, amount: num(amount), date: date.value, late: late.checked, src: src.value }],
    s && { ask: `${md(s.date)} ${s.name} ${yen(s.yen)} を削除する？元に戻せないよ。`, path: '/api/spot/delete', data: { id: s.id } });
}
async function fundForm(f) {
  $('error').hidden = true;
  let list = [];
  if (!f) { $('addFund').disabled = true; try { ({ list } = await api('/api/funds', {})); } catch (e) { fail(e); return; } finally { $('addFund').disabled = false; } }
  const units = amountInput(f?.units), plan = amountInput(f?.plan), q = input('', { placeholder: 'オールカントリー', type: 'search' }), sel = el('select');
  const flat = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const show = () => { const hit = list.filter((x) => flat(x.name).includes(flat(q.value))); sel.replaceChildren(...options([['', hit.length ? `選んでね(${hit.length}本)` : '見つからないよ'], ...hit.map((x) => [x.code, x.name])], hit.length === 1 ? hit[0].code : '')); };
  q.oninput = show; show();
  openForm(f ? f.name : '投信を追加', [...(f ? [] : [field('名前で探す', q), field('投信', sel)]), field('持ってる口数', units), field('毎月のカード積立額(円)', plan)],
    () => ['/api/fund/save', { id: f?.id, code: sel.value, units: num(units), plan: plan.value.trim() ? toInt(plan.value) || 0 : null }],
    f && { ask: `${f.name}を削除する？値段を自動で取らなくなるよ。残高はそのまま残るよ。`, path: '/api/fund/delete', data: { id: f.id } });
}
function recForm(r) {
  const name = input(r?.name, { placeholder: '家賃' }), amount = amountInput(r?.amount), cat = el('select', {}, ...catOptions(r?.category || (D.categories.includes('住宅') ? D.subs['住宅'].includes('家賃') ? '住宅/家賃' : '住宅' : 'その他'))), src = el('select', {}, ...accOpts(r?.src));
  const day = el('select', {}, ...options(Array.from({ length: 31 }, (_, i) => [String(i + 1), `${i + 1}日`]), String(r?.day || 27))), start = el('select', {}, ...options([['0', '今月から'], ['1', '来月から']]));
  openForm('毎月の支払い', [field('内容', name), field('金額(円)', amount), field('分類', cat), field('支払う口座', src), field('毎月何日', day), ...(r ? [] : [field('いつから', start)])],
    () => ['/api/rec/save', { id: r?.id, name: name.value, amount: num(amount), category: cat.value, src: src.value, day: Number(day.value), nextMonth: start.value === '1' }],
    r && { ask: `${r.name}を削除する？もう記録した分は残るよ。`, path: '/api/rec/delete', data: { id: r.id } });
}
// 大カテゴリの画面。小カテゴリを足す・直す・消すのもここから
const catAsk = (c) => { const used = Object.entries(D.uses).reduce((n, [k, v]) => (k.split('/')[0] === c ? n + v : n), 0); return `「${c}」を小カテゴリごと削除する？${used ? `\n買い物の記録${used}件は消えないで、「未分類」に入るよ。` : ''}`; };
function catForm(c) {
  const lock = D.locked.includes(c), name = input(c, { disabled: lock }), box = el('div', { className: 'subs' }), list = el('div'), err = el('p', { className: 'bad', role: 'alert' });
  // 小カテゴリは、この画面のまま足す・消す・並べかえる
  const run = async (path, data) => { err.textContent = ''; try { await api(path, data); await load(true); } catch (e) { err.textContent = e.message; return false; } finally { draw(); } return true; };
  const draw = () => list.replaceChildren(...(D.subs[c] || []).map((s) => {
    const del = () => confirm(`「${s}」を削除する？${D.uses[`${c}/${s}`] ? `\n買い物の記録${D.uses[`${c}/${s}`]}件は消えないで、「${c}」に入るよ。` : ''}`) && run('/api/category/delete', { name: `${c}/${s}` });
    const r = el('div', { className: 'line' }, el('span', { textContent: s }), el('span', { className: 'btns' },
      ...(D.fixedSubs.includes(`${c}/${s}`) ? [] : [el('button', { type: 'button', textContent: '直す', ariaLabel: `${s}を直す`, onclick: () => subForm(c, s) })]),
      el('button', { type: 'button', className: 'del', textContent: '削除', ariaLabel: `${s}を削除`, onclick: () => del() })));
    r.dataset.sort = s; return swipe(r, del);
  }));
  const add = input('', { placeholder: '新しい小カテゴリ', ariaLabel: '新しい小カテゴリ', maxLength: 20 });
  const put = async () => { if (!add.value.trim()) { add.focus(); return; } add.focus(); if (await run('/api/category/save', { parent: c, name: add.value })) add.value = ''; };
  add.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); put(); } };
  if (c) {
    draw(); sortable(list, (order) => run('/api/category/sort', { parent: c, list: order }));
    box.append(el('b', { textContent: '小カテゴリ' }), list, el('div', { className: 'addrow' }, add, el('button', { type: 'button', textContent: '追加', onclick: put })), err);
  }
  openForm(c || '大カテゴリを追加', [field('名前', name), ...(c ? [box] : [])],
    () => (add.value.trim() ? ['/api/category/save', { parent: c, name: add.value }] : ['/api/category/save', { old: c, name: name.value }]), c && !lock && { ask: catAsk(c), path: '/api/category/delete', data: { name: c } }, null,
    c ? null : () => catForm(name.value.trim())); // 足したら、そのまま小カテゴリを足せるようにする
}
const inAsk = (c) => `「${c}」を削除する？${D.uses[c] ? `\n収入の記録${D.uses[c]}件は消えないで、「${D.restIncome}」に入るよ。` : ''}`;
function inForm(c) {
  const name = input(c);
  openForm(c || '収入の分類を追加', [field('名前', name)], () => ['/api/income/save', { old: c, name: name.value }], c && { ask: inAsk(c), path: '/api/income/delete', data: { name: c } });
}
function subForm(c, s) {
  const name = input(s);
  openForm(`${c} › ${s}`, [field('名前', name)], () => ['/api/category/save', { old: `${c}/${s}`, name: name.value }], null, null, () => catForm(c), true);
}
// 長押しで上下に動かす。data-sort のついた行が対象で、離したら done(新しい順番) を呼ぶ
let dragging = false;
function sortable(box, done) {
  let hold = 0, d = null;
  const rows = () => [...box.children].filter((x) => x.dataset.sort);
  const place = () => { // 指の位置に合わせて、ほかの行をよける
    const dy = d.y - d.y0 + d.scroller.scrollTop - d.s0, mid = d.tops[d.i] + d.h / 2 + dy; d.to = d.i;
    d.el.style.transform = `translateY(${dy}px) scale(1.02)`;
    d.rows.forEach((r, k) => {
      if (k === d.i) return; const c = d.tops[k] + d.hs[k] / 2, up = k > d.i && mid > c, down = k < d.i && mid < c;
      r.style.transform = up ? `translateY(${-d.h}px)` : down ? `translateY(${d.h}px)` : ''; if (up) d.to = Math.max(d.to, k); if (down) d.to = Math.min(d.to, k);
    });
  };
  const edge = () => { // 上や下のはしに来たら、画面を送る
    if (!d) return; const low = d.scroller.tagName === 'DIALOG' ? d.scroller.getBoundingClientRect().bottom - 60 : innerHeight - 130, high = d.scroller.tagName === 'DIALOG' ? d.scroller.getBoundingClientRect().top + 60 : 110;
    const v = d.y > low ? 7 : d.y < high ? -7 : 0; if (v) { d.scroller.scrollTop += v; place(); } d.raf = requestAnimationFrame(edge);
  };
  const start = (r, y, id) => {
    const l = rows(), rect = l.map((x) => x.getBoundingClientRect()), scroller = box.closest('dialog') || document.scrollingElement, i = l.indexOf(r);
    d = { el: r, id, y, y0: y, rows: l, i, to: i, tops: rect.map((x) => x.top), hs: rect.map((x) => x.height), h: rect[i].height, scroller, s0: scroller.scrollTop };
    dragging = true; box.classList.add('sorting'); r.classList.add('lift'); navigator.vibrate?.(10); place(); edge();
  };
  const end = (ok) => {
    clearTimeout(hold); if (!d) return; const { rows: l, i, to, el: r, raf } = d; cancelAnimationFrame(raf); d = null; dragging = false;
    l.forEach((x) => { x.style.transform = ''; }); box.classList.remove('sorting'); r.classList.remove('lift');
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); }; box.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => box.removeEventListener('click', stop, true), 50); // 離したときに開かないように
    if (!ok || to === i) return; l.splice(to, 0, l.splice(i, 1)[0]);
    box.prepend(...l); done(l.map((x) => x.dataset.sort));
  };
  let at = null;
  box.addEventListener('pointerdown', (e) => {
    const r = e.target.closest('[data-sort]'), b = e.target.closest('button'); if (!r || (b && b !== r) || e.button || !e.isPrimary || d) return;
    at = { x: e.clientX, y: e.clientY }; clearTimeout(hold); hold = setTimeout(() => start(r, at.y, e.pointerId), 380);
  });
  document.addEventListener('pointermove', (e) => {
    if (d) { if (e.pointerId === d.id) { d.y = e.clientY; place(); } } else if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 8) { clearTimeout(hold); at = null; }
  });
  document.addEventListener('pointerup', () => { at = null; end(true); }); document.addEventListener('pointercancel', () => { at = null; end(false); });
  box.addEventListener('touchmove', (e) => { if (d) e.preventDefault(); }, { passive: false }); // 動かしてる間は、画面を流さない
  box.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-sort]')) e.preventDefault(); });
}
// 左にスワイプしたら消す。離す前に戻せばやめられる
const swipes = new WeakMap(), swipe = (r, del) => { r.classList.add('swipe'); swipes.set(r, del); return r; };
let sw = null;
document.addEventListener('pointerdown', (e) => {
  const r = e.target.closest?.('.swipe'); if (!r || e.button || !e.isPrimary || sw?.on) return;
  sw = { r, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, go: false };
});
document.addEventListener('pointermove', (e) => {
  if (!sw || e.pointerId !== sw.id) return; const dx = sw.x - e.clientX /* 左に動かした長さ */, dy = Math.abs(e.clientY - sw.y);
  if (!sw.on) { if (dragging || dy > 10 || dx < -10) { sw = null; return; } if (dx < 12 || dx < dy * 1.5) return; sw.on = true; sw.r.classList.add('swiping'); }
  const x = Math.max(0, dx - 12); sw.go = x > 90; sw.r.classList.toggle('far', sw.go); sw.r.style.transform = `translateX(${-x}px)`;
});
const swipeEnd = (ok) => (e) => {
  if (!sw || e.pointerId !== sw.id) return; const { r, on, go } = sw; sw = null; if (!on) return;
  const stop = (x) => { x.preventDefault(); x.stopPropagation(); }; document.addEventListener('click', stop, { capture: true, once: true }); // 離したときに開かないように
  setTimeout(() => {
    document.removeEventListener('click', stop, true); if (ok && go) swipes.get(r)();
    r.classList.remove('far'); r.classList.add('home'); r.style.transform = ''; setTimeout(() => r.classList.remove('swiping', 'home'), 260);
  }, 30);
};
document.addEventListener('pointerup', swipeEnd(true)); document.addEventListener('pointercancel', swipeEnd(false));
sortable($('inset'), (list) => act('/api/income/sort', { list }));
sortable($('catset'), (list) => act('/api/category/sort', { list: [...list, ...D.categories.filter((c) => c !== '未分類' && !list.includes(c))] })); // 出していない分類は後ろに

// ---- 操作 ----
async function go(v) { view = v; only = side = ''; await load(true); scrollTo(0, 0); }
document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => { $('q').value = ''; go(b.dataset.view); }; });
// 割り勘。人数を選ぶと、返してもらう分を計算する(割り切れない分は自分がもつ)。row(名前, 部品)=1行の作り方
function makeSplit(amount, row, t) {
  const sel = el('select', { className: 'plain', ariaLabel: '割り勘' }, ...options([['', 'しない'], ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [String(n), `${n}人で割る`]), ['x', '返してもらう額を自分で入れる'], ['all', '全額立て替え']], t?.lent ? 'x' : ''));
  const lent = amountInput(t?.lent || null), who = input(t?.who, { className: 'plain', placeholder: '名前', maxLength: 50 }), mine = el('p', { className: 'note' });
  const rows = [row('もらう', lent, '円'), row('だれ', who)];
  const calc = (e) => {
    const n = toInt(amount.value) || 0, v = sel.value; rows.forEach((r) => { r.hidden = !v; });
    if (v !== 'x' && e?.target !== lent) lent.value = v && n > 0 ? (v === 'all' ? n : Math.floor(n / Number(v)) * (Number(v) - 1)).toLocaleString('ja-JP') : '';
    const back = toInt(lent.value) || 0; mine.hidden = !v || !n; mine.textContent = back > n ? '返してもらう額が、払った額より多いよ' : `自分の分 ${yen(n - back)}`;
  };
  sel.onchange = (e) => { calc(e); if (sel.value === 'x') lent.focus(); }; lent.oninput = (e) => { sel.value = 'x'; calc(e); }; amount.addEventListener('input', calc); calc();
  return { rows: [row('割り勘', sel), ...rows, mine], reset: () => { sel.value = ''; who.value = ''; calc(); },
    value: () => { if (!sel.value) return { lent: 0, who: '' }; const n = lent.value.trim() ? toInt(lent.value) : 0; return { lent: Number.isNaN(n) ? -1 : n, who: who.value }; } };
}
const qSplit = makeSplit($('amount'), (name, input, unit) => el('div', { className: 'qrow' }, el('span', { className: 'ql', textContent: name }), input, ...(unit ? [el('span', { textContent: unit })] : [])));
$('qSplit').append(...qSplit.rows);
function backForm(t) {
  const amount = amountInput(t.owed), dst = el('select', {}, ...options(D.accounts.filter((a) => !['card', 'invest'].includes(a.type)).map((a) => [a.id, a.name]), cashId())), date = input(D.today, { type: 'date' });
  // もう入っているお金を選んだら、金額・口座・日付はその記録のものを使う
  const got = el('select', {}, ...options([['', '入ってない(新しく入れる)'], ...[...t.near].sort((a, b) => Math.abs(a.amount - t.owed) - Math.abs(b.amount - t.owed)).map((x) => [String(x.id), `${x.date.replaceAll('-', '/')} ${x.merchant || '(名前なし)'} ${yen(x.amount)}`])], ''));
  const rows = [field('返ってきた金額(円)', amount), field('入った口座', dst), field('日付', date)]; got.onchange = () => rows.forEach((r) => { r.hidden = Boolean(got.value); });
  openForm('返してもらった', [none(`${md(t.date)} ${shop(t)}${t.who ? `・${t.who}` : ''}。残りは${yen(t.owed)}`), ...(t.near.length ? [field('もう入ってるお金から選ぶ', got)] : []), ...rows],
    () => {
      const chosen = t.near.find((x) => String(x.id) === got.value); if (chosen) return ['/api/lent/link', { id: chosen.id, to: t.id }];
      const n = num(amount), data = { id: t.id, amount: n, dst: dst.value, date: date.value }, off = (x) => Math.abs(x.amount - n);
      // だいたい同じ額(1割か100円まで)の収入がもう入っていたら、二重にしないか聞く
      const x = n > 0 && n <= t.owed && t.near.filter((c) => Math.abs(Date.parse(c.date) - Date.parse(date.value)) <= D.near * 86400000 && off(c) <= Math.max(100, Math.round(n / 10))).sort((a, b) => off(a) - off(b) || (b.dst === dst.value) - (a.dst === dst.value))[0];
      if (x) data.use = confirm(`${md(x.date)}に「${x.merchant || '名前なし'}」から${yen(x.amount)}(${accName(x.dst) || '口座なし'})が、もう入ってるよ。\nこれが返ってきた分？\n\nOK → 1つにまとめる\nキャンセル → 別のお金として足す`) ? x.id : 0;
      return ['/api/lent/back', data];
    }, null,
    { label: 'もう返ってこない', ask: `残りの${yen(t.owed)}を、自分の支出にする？`, path: '/api/lent/drop', data: { id: t.id } });
}

// 入力の画面
let qKind = 'out', qCat = '食費', qTimer = 0, qSrcOf = '';
const qSay = (t, bad) => { clearTimeout(qTimer); $('qMsg').textContent = t; $('qMsg').className = bad ? 'bad' : ''; if (t) qTimer = setTimeout(() => { $('qMsg').textContent = ''; }, bad ? 6000 : 3000); };
function drawQuick() {
  const out = qKind === 'out', mv = qKind === 'move', list = out ? D.categories.filter((c) => c !== '未分類') : D.income, [b, s] = qCat.split('/');
  if (!list.includes(b)) qCat = list[0]; else if (s && !D.subs[b].includes(s)) qCat = b;
  document.querySelectorAll('#qKind button').forEach((x) => { x.ariaPressed = String(x.dataset.kind === qKind); });
  $('qSplit').hidden = !out; $('qDstRow').hidden = !mv; $('qCatRow').hidden = mv; $('qLabel').textContent = mv ? '金額' : out ? '支出' : '収入'; $('qSrcLabel').textContent = mv ? 'から' : out ? '払い方' : '入り先'; $('qSend').textContent = `${mv ? '振替' : out ? '支出' : '収入'}を入力する`;
  const ways = (mv ? ['bank', 'pay', 'cash', 'invest'] : ['cash', 'pay']).flatMap((type) => D.accounts.filter((a) => a.type === type)); // カードや銀行の分はメールとCSVから入るので、ここには出さない(「くわしく入力」では選べる)
  keep($('quickSrc'), options([...(out && ways.length ? [] : [['', mv ? '選んでね' : '選ばない']]), ...ways.map((a) => [a.id, a.name])]));
  if (mv) keep($('quickDst'), options([['', '選んでね'], ...ways.map((a) => [a.id, a.name])]));
  if (qSrcOf !== qKind) { qSrcOf = qKind; $('quickSrc').value = out ? cashId() : ''; } // 最初と、支出⇔収入を切りかえたとき
  $('qCatIcon').replaceChildren(icon(qCat.split('/')[0])); $('qCatText').textContent = qCat.replace('/', ' › '); drawDate();
}
// 分類を選ぶ画面。top がなければ大カテゴリ、あればその小カテゴリを並べる
const still = matchMedia('(prefers-reduced-motion:reduce)');
// いま選んでいる分類の行き先。{ value: 選択中, income: 収入の分類か, title: だれの分類か, done: 決まったとき }
let ask = {};
function openCats(to) { ask = to; drawCats(); $('catDlg').showModal(); $('catTitle').focus(); }
function closeCats() { // 下にすべらせてから閉じる
  const d = $('catDlg'); if (!d.open || d.classList.contains('closing')) return;
  d.classList.add('closing'); setTimeout(() => { d.close(); d.classList.remove('closing'); }, still.matches ? 0 : 230);
}
// 大⇔小の切りかえ。高さは変えたあとの形にしてから、ずれた分だけ transform で動かす(高さを動かすとかくかくするため)
function slideCats(top) {
  const d = $('catDlg'), from = d.offsetHeight; drawCats(top); if (still.matches) return;
  const o = { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' };
  d.animate([{ transform: `translateY(${d.offsetHeight - from}px)` }, { transform: 'none' }], o);
  $('catTiles').animate([{ opacity: 0, transform: `translateX(${top ? 48 : -48}px)` }, { opacity: 1, transform: 'none' }], o);
}
function drawCats(top) {
  const out = !ask.income, [b, s] = (ask.value || '').split('/'), pick = (c) => (e) => {
    const { done } = ask; if (!done) return; ask.done = null; // 2回押しても1回だけ
    document.querySelectorAll('#catTiles .tile').forEach((x) => { x.ariaPressed = String(x === e.currentTarget); }); done(c);
    setTimeout(closeCats, still.matches ? 0 : 130); // 選んだ枠が見えてから閉じる
  };
  const tile = (name, text, on, onclick) => el('button', { type: 'button', className: 'tile', ariaPressed: String(on), onclick }, icon(name), el('span', { textContent: text }));
  $('catBack').hidden = !top; $('catTitle').textContent = top === '@move' ? 'どこへ移した？' : top || ask.title || '分類を選ぶ';
  // 銀行や電子マネーから出たお金は、支出に数えない振替としても選べる
  const { move } = ask, moves = () => [...(D.accounts.find((a) => a.id === move.src)?.type === 'bank' ? ['bill'] : []), ...D.accounts.filter((a) => a.type !== 'card' && a.id !== move.src).map((a) => a.id)].map((to) => tile(MOVES, moveName(to), false, (e) => { ask.done &&= () => act('/api/move', { id: move.id, to }); pick('')(e); }));
  if (ask.find) { // しぼりこみ用。大カテゴリを選ぶと、小カテゴリの前に「(大カテゴリ)すべて」も出す
    if (side === 'in') return showTiles([tile('すべて', 'すべて', !ask.value, pick('')), ...D.income.map((c) => tile(c, c, c === ask.value, pick(c)))]);
    return showTiles(top ? [tile(top, `${top}すべて`, ask.value === top, pick(top)), ...D.subs[top].map((x) => tile(top, x, ask.value === `${top}/${x}`, pick(`${top}/${x}`)))]
      : [tile('すべて', 'すべて', !ask.value, pick('')), ...D.categories.filter((c) => c !== MOVES || D.movesUsed).map((c) => tile(c, c, c === b, D.subs[c].length ? () => slideCats(c) : pick(c))), ...(side ? [] : [tile(MOVES, '振替', ask.value === '@move', pick('@move'))])]);
  }
  showTiles([...(top === '@move' ? moves() : top
    ? D.subs[top].map((x) => tile(top, x, b === top && s === x, pick(`${top}/${x}`)))
    : (out ? D.categories.filter((c) => c !== '未分類' && canPick(c, ask.value)) : D.income).map((c) => tile(c, c, c === b, out && D.subs[c].length ? () => slideCats(c) : pick(c)))), ...(!top && move ? [tile(MOVES, '振替', false, () => slideCats('@move'))] : [])]);
}
function showTiles(list) {
  $('catTiles').replaceChildren(...list); $('catDlg').scrollTop = 0; if ($('catDlg').open) $('catTitle').focus();
}
// 調べてもらう用。金額・日付と、振込の相手の名前は入れない
const copyNames = () => D.unknown.map((s) => s.name).filter((n) => !/振込|送金|フリコミ|ソウキン|振替/.test(n.normalize('NFKC')));
$('copyShops').onclick = async () => {
  const b = $('copyShops'), l = copyNames(); let ok = true; try { await navigator.clipboard.writeText(l.join('\n')); } catch { ok = false; }
  b.textContent = ok ? `${l.length}件コピーしたよ` : 'コピーできなかったよ'; setTimeout(() => { b.textContent = 'お店の名前だけコピー'; }, 2500);
};
$('qCatBtn').onclick = () => openCats({ value: qCat, income: qKind === 'in', done: (c) => { qCat = c; drawQuick(); } });
$('catBack').onclick = () => slideCats(); $('catClose').onclick = closeCats; $('catDlg').oncancel = (e) => { e.preventDefault(); closeCats(); };
$('catDlg').onclick = (e) => { if (e.target === $('catDlg')) closeCats(); }; // 外側を押したら閉じる
function drawDate() {
  const v = $('date').value; if (!v) { $('dText').textContent = '日付を選んでね'; return; }
  const [y, m, d] = v.split('-').map(Number); $('dText').textContent = `${y}年${m}月${d}日(${'日月火水木金土'[new Date(y, m - 1, d).getDay()]})`;
}
const stepDay = (n) => { const [y, m, d] = ($('date').value || D.today).split('-').map(Number); $('date').value = new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); drawDate(); };
$('dPrev').onclick = () => stepDay(-1); $('dNext').onclick = () => stepDay(1); $('date').onchange = $('date').oninput = drawDate;
document.querySelectorAll('#qKind button').forEach((x) => { x.onclick = () => { qKind = x.dataset.kind; drawQuick(); }; });
$('quick').onsubmit = async (e) => {
  e.preventDefault(); const amount = toInt($('amount').value), out = qKind === 'out', acc = $('quickSrc').value;
  if (!amount) { qSay('先に金額を入れてね', true); $('amount').focus(); return; }
  const mv = qKind === 'move', to = $('quickDst').value;
  if (mv && (!acc || !to || acc === to)) { qSay(acc && acc === to ? '「から」と「へ」に別の口座を選んでね' : '「から」と「へ」を選んでね', true); $(acc ? 'quickDst' : 'quickSrc').focus(); return; }
  $('qSend').disabled = true;
  try {
    const ok = await act('/api/add', { kind: qKind, amount, merchant: $('qName').value, category: mv ? '' : qCat, src: out || mv ? acc : '', dst: mv ? to : out ? '' : acc, date: $('date').value, ...(out && qSplit.value()) });
    if (!ok) { qSay($('error').textContent, true); return; }
    qSay(`${mv ? '振替' : qCat.split('/').pop()} ${yen(amount)}を入れたよ`); $('amount').value = $('qName').value = ''; qSplit.reset(); $('quickSrc').value = out ? cashId() : ''; $('quickDst').value = ''; $('date').value = D.today; drawDate(); document.activeElement?.blur();
  } finally { $('qSend').disabled = false; }
};
$('settings').onsubmit = async (e) => {
  e.preventDefault(); document.activeElement?.blur();
  const ok = await act('/api/settings', { foodBudget: num($('budget')), includeEatingOut: $('eatOut').checked });
  $('saved').textContent = ok ? '保存したよ' : ''; setTimeout(() => { $('saved').textContent = ''; }, 2500);
};
const move = (n) => { const [y, m] = month.split('-').map(Number), d = new Date(y, m - 1 + n, 1); month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return load(true); };
$('prev').onclick = () => move(-1); $('next').onclick = () => move(1);
// カレンダーと分類を左右になぞると月が変わる(左へ=次の月、右へ=前の月)。指についてきて、はなすとすべって入れかわる
let cs = null, calBusy = false, calSkip = 0, calIn = null; // calIn: 新しい月が入ってくる動き。途中でも、次をなぞれる
const calGo = async (box, from, step) => {
  const w = box.offsetWidth, still = matchMedia('(prefers-reduced-motion:reduce)').matches, slide = (a, b, ms, easing) => (still ? null : box.animate([{ transform: `translateX(${a}px)`, opacity: 1 - Math.min(1, Math.abs(a) / w) }, { transform: `translateX(${b}px)`, opacity: 1 - Math.min(1, Math.abs(b) / w) }], { duration: ms, easing, fill: 'forwards' }));
  const done = (a, ms) => a && Promise.race([a.finished.catch(() => {}), new Promise((r) => { setTimeout(r, ms + 80); })]); // 画面がかくれていて動きが止まっても、先に進む
  calBusy = true; let out = null;
  try {
    out = slide(from, step ? -step * w : 0, step ? 140 : 220, step ? 'ease-in' : 'cubic-bezier(.22,1,.36,1)'); box.style.transform = box.style.opacity = ''; await done(out, step ? 140 : 220);
    if (step) { await move(step); const come = calIn = slide(step * w, 0, 260, 'cubic-bezier(.22,1,.36,1)'); done(come, 260)?.then(() => come.cancel()); }
  } finally { out?.cancel(); calBusy = false; }
};
const calArea = { cal: 'cal', 'f-cat': 'catBox' }; // なぞるところ: 動くもの
for (const [area, box] of Object.entries(calArea)) $(area).addEventListener('pointerdown', (e) => { cs = e.button || !e.isPrimary || calBusy ? null : { box: $(box), id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, dx: 0, on: false }; });
addEventListener('pointermove', (e) => {
  if (!cs || e.pointerId !== cs.id) return;
  const dx = e.clientX - cs.x, dy = Math.abs(e.clientY - cs.y);
  if (!cs.on) { if (dy > 10 && dy > Math.abs(dx)) { cs = null; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < dy * 1.5) return; cs.on = true; calIn?.cancel(); }
  cs.dx = dx < 0 && $('next').disabled ? dx * .2 : dx; // 次の月がないときは、少しだけ動いて戻る
  cs.box.style.transform = `translateX(${cs.dx}px)`; cs.box.style.opacity = 1 - Math.min(1, Math.abs(cs.dx) / cs.box.offsetWidth);
});
const calEnd = (e) => {
  if (!cs || e.pointerId !== cs.id) return;
  const { box, on, dx, at } = cs; cs = null; if (!on) return;
  calSkip = e.timeStamp; const far = Math.abs(dx) > box.offsetWidth * .25 || (Math.abs(dx) > 30 && Math.abs(dx) / (e.timeStamp - at) > .4);
  calGo(box, dx, e.type === 'pointerup' && far && !(dx < 0 && $('next').disabled) ? (dx < 0 ? 1 : -1) : 0);
};
addEventListener('pointerup', calEnd); addEventListener('pointercancel', calEnd);
for (const area of Object.keys(calArea)) $(area).addEventListener('click', (e) => { if (calBusy || e.timeStamp - calSkip < 300) { e.stopPropagation(); e.preventDefault(); } }, true); // なぞったあとに、日や分類を押したことにしない
let timer; $('q').oninput = () => { clearTimeout(timer); timer = setTimeout(() => load(true), 200); }; $('fc').onclick = () => openCats({ find: true, value: only, title: 'どの分類を見る？', done: (c) => { only = c; load(true); } });
$('addTx').onclick = () => D && txForm(); $('addAcc').onclick = () => accForm(); $('buyDay').onchange = () => setDay($('buyDay'));
$('addFund').onclick = () => fundForm(); $('addRec').onclick = () => recForm(); $('addCat').onclick = () => catForm(); $('addIn').onclick = () => inForm();
$('pick').onclick = () => $('file').click();
$('file').onchange = async () => {
  const files = [...$('file').files], out = []; $('file').value = ''; if (!files.length) return;
  let to = ''; $('pick').disabled = true; $('error').hidden = true; $('uploaded').textContent = '読み込み中…';
  for (const f of files) { // 1つ読めなくても、残りは続ける
    try { const v = await api('/api/upload', { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }); out.push(v.message); if (v.month > to) to = v.month; }
    catch (e) { out.push(`⚠ ${f.name}: ${e.message}`); }
  }
  $('pick').disabled = false; await load(true);
  $('uploaded').replaceChildren(...out.map((t) => el('div', { textContent: t })), ...(to ? [el('button', { type: 'button', textContent: `${Number(to.slice(5))}月を見る`, onclick: () => { month = to; go('flow'); } })] : []));
};
document.querySelectorAll('[data-practice]').forEach((b) => { b.onclick = () => act('/api/practice', { kind: b.dataset.practice }); });
$('reset').onclick = () => confirm('練習データを全部消して、最初に戻す？') && act('/api/reset', {});

// ---- メール ----
async function sync() {
  if (!K.isOpen()) return;
  K.api('/api/prices', {}).then(() => load()).catch(console.error); // 投信の値段(メールを待たせない)
  $('syncNow').disabled = true; $('mailText').textContent = 'メールを確認中…';
  try { await K.api('/api/sync', {}); } catch (e) { fail(e); }
  K.api('/api/prices', {}).then(() => load()).catch(console.error); // メールで新しい積立が入ったとき
  $('syncNow').disabled = false; await load();
  if (D) drawMail();
}
function drawMail() {
  $('mail').hidden = view !== 'svc';
  // 見てほしいものがある画面のボタンに、赤い点をつける
  const dot = (v, on, say) => { const b = document.querySelector(`.dock [data-view=${v}]`); b.classList.toggle('dot', on); if (on) b.title = say; else b.removeAttribute('title'); };
  dot('svc', !D.mail.connected, 'Gmailにつながってないよ'); dot('flow', D.unknown.length > 0 || D.same.length > 0, '確認してほしい記録があるよ');
  $('mailText').textContent = D.mail.connected || D.mail.status !== 'Gmailにつながってないよ' ? D.mail.status : '';
  $('link').hidden = D.mail.connected; $('syncNow').hidden = !D.mail.connected;
}
$('syncNow').onclick = sync; $('link').onclick = () => K.login();
setInterval(sync, 5 * 60000); // 開いてる間は5分ごと

// ---- 合言葉 ----
let restoring = '';
async function enter() {
  $('pass').value = $('pass2').value = ''; restoring = ''; $('gate').hidden = true; document.body.classList.remove('locked');
  await load(true); drawMail(); await sync();
}
async function gate() {
  const has = await K.exists();
  $('gate').hidden = false; document.body.classList.add('locked');
  const mode = restoring ? 'restore' : has ? 'unlock' : 'create';
  $('gateText').textContent = { unlock: '合言葉を入れてね。', restore: 'バックアップを作ったときの合言葉を入れてね。', create: '合言葉を決めてね(8文字以上)。あとでまた使うから、控えておいてね。' }[mode];
  $('pass2box').hidden = mode !== 'create'; $('gateGo').textContent = { unlock: '開く', restore: '戻す', create: 'はじめる' }[mode];
  $('pass').autocomplete = mode === 'create' ? 'new-password' : 'current-password';
  $('restore').hidden = has || Boolean(restoring); $('erase').hidden = !has;
  $('gate').onsubmit = async (e) => {
    e.preventDefault(); const err = $('gateErr'); err.textContent = '';
    if (mode === 'create' && $('pass').value !== $('pass2').value) { err.textContent = '2つの合言葉がちがうよ'; return; }
    $('gateGo').disabled = true;
    try {
      await K.open(mode, $('pass').value, restoring);
      await enter();
    } catch (x) { err.textContent = x.message; } finally { $('gateGo').disabled = false; }
  };
}
$('restore').onclick = () => $('backupFile').click();
$('backupFile').onchange = async () => { const f = $('backupFile').files[0]; $('backupFile').value = ''; if (f) { restoring = await f.text(); gate(); } };
$('erase').onclick = async () => { if (confirm('この端末の家計簿を全部削除する？バックアップがないと元に戻せないよ。')) { await K.erase(); gate(); } };
$('backup').onclick = async () => {
  const name = `家計簿バックアップ-${D.today}.json`, file = new File([await K.backup()], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
$('lock').onclick = async () => { if (confirm('鍵をかける？次に開くときは合言葉がいるよ。忘れてたら開けないよ。')) { await K.lock(); location.reload(); } };
// 新しい版があれば切りかえる。true=切りかえて開き直すところ
async function renew(ms) {
  const sw = navigator.serviceWorker, reg = await sw?.getRegistration(); if (!reg || !sw.controller) return false; // はじめて開いたとき
  const changed = new Promise((r) => { sw.addEventListener('controllerchange', () => r(true), { once: true }); }), wait = (t) => new Promise((r) => { setTimeout(() => r(false), t); });
  try { if (await Promise.race([reg.update().then(() => true), wait(ms)]) !== true) return false; } catch { return false; } // 電波がないとき
  return reg.installing || reg.waiting ? Promise.race([changed, wait(8000)]) : false;
}
const idle = () => !$('dlg').open && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
let left = 0, day = new Date().toDateString();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { left = Date.now(); return; }
  if (!K.isOpen()) return;
  if (Date.now() - left > 50 * 60000) { location.reload(); return; } // Gmailの許可は1時間で切れるので、長くはなれたら開き直してつなぎ直す
  if (Date.now() - left > 60000 && idle() && await renew(4000) && idle()) { location.reload(); return; }
  if (day !== new Date().toDateString()) { day = new Date().toDateString(); await K.due(); await load(true); }
  sync();
});

(async () => {
  document.querySelectorAll('.practice').forEach((e) => { e.hidden = !K.practice; });
  if ('serviceWorker' in navigator) {
    if (!location.hash && await renew(4000)) { location.reload(); return; } // Googleから戻ってきたところ(#つき)では、許可をなくさないように開き直さない
    navigator.serviceWorker.register('sw.js').catch(console.error);
  }
  // 2つの画面で同時に開くと、片方の記録が消えてしまうので1つだけにする
  if (navigator.locks) {
    const ok = await new Promise((r) => navigator.locks.request(`kakeibo-${K.practice}`, { ifAvailable: true }, (l) => { r(Boolean(l)); return l ? new Promise(() => {}) : null; }));
    if (!ok) { $('gate').hidden = false; $('gate').replaceChildren(el('p', { textContent: '別の画面で家計簿を開いてるよ。そっちを閉じてから開き直してね。' })); return; }
  }
  await K.start();
  let opened = false; try { opened = await K.open('resume'); } catch (e) { console.error(e); }
  await (opened ? enter() : gate());
})();
// 指2本の拡大を止める(iPhoneは viewport の指定だけだと止まらないことがある)
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
})();
