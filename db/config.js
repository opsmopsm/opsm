// 画像・音声の置き場所。ここ1か所を書き変えると、データベースページの画像の読み込み先が全部切り替わります。
// 例）GitHub Pages のまま: '../daijiten/'
//     Cloudflare R2 など別の置き場: 'https://（R2の公開URL）/'
window.DB_CONFIG = {
  mediaBase: '../daijiten/'
};
