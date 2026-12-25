"""PC の曲フォルダ（01〜06 の形）から、受け取り口（inbox）に入れる中身を作る。

曲フォルダの形（F:\\AI音楽データ\\YYMMDD_曲名\\）:
  01_音源データ  … mp3 など。名前に「本番」を含むものがあればそれ、無ければ mp3 が1つだけのときそれを使う
  02_ジャケット  … 画像1枚（複数あれば名前順で最初）
  03_歌詞        … 歌詞.txt（1行目=曲名、2行目=SUNOのURL、空行のあとが歌詞）
  04_素材画像    … 画像（R2 の 02_画像_image/<曲フォルダ>/ に入り、素材集に出る）
  05_動画        … 使わない
  06_info        … info.txt（HP の曲情報。【備考】【メモ】は自分用なので HP には出さない）

使い方:
  python tools/media/songfolder.py <曲フォルダ> <出力先のinboxフォルダ> [--full] [--force]

  --full  フル音源も R2 に上げて、HP から聞けるようにする（付けなければ先頭30秒の試聴だけ）

出力先には inbox/ の中身の形（01_音楽_music/<曲フォルダ>/... と 02_画像_image/<曲フォルダ>/...）で
ファイルを作る。これを inbox- ブランチの inbox/ に置いて push すると、HP に載る。

まだ公開しない曲を間違って出さないように、次のときは止まる（--force で続ける）:
  - 曲フォルダ名に「(非)」「（非）」が入っている
  - info.txt に「公開: いいえ」と書いてある
"""
import os, re, shutil, sys
from pathlib import Path

R2_BASE = os.environ.get('R2_PUBLIC_URL', 'https://pub-303535192a4d4b49b0307252853dfe8b.r2.dev').rstrip('/')
IMAGE = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.jfif'}
AUDIO = {'.mp3', '.wav', '.m4a', '.flac', '.ogg'}
PRIVATE_SECTIONS = ('備考', 'メモ')


def read(p: Path) -> str:
    return p.read_text(encoding='utf-8-sig').replace('\r\n', '\n')


def files(d: Path, exts):
    if not d.is_dir():
        return []
    return sorted(p for p in d.iterdir() if p.is_file() and p.suffix.lower() in exts)


def strip_private(text: str) -> str:
    """【備考】【メモ】の段落を取り除く（次の【 】か --- まで）。"""
    out, skip = [], False
    for line in text.split('\n'):
        m = re.match(r'^【(.+?)】\s*$', line.strip())
        if m:
            skip = m.group(1) in PRIVATE_SECTIONS
        elif line.strip() == '---':
            skip = False
        if not skip:
            out.append(line)
    return '\n'.join(out).rstrip('\n') + '\n'


HEAD_KEYS = ('タイトル', 'よみ', '日付', 'タグ', 'イベント', 'シリーズ', 'ジャケット', '試聴', '長さ', 'Suno', 'ID',
             '一言', 'MV', 'フル音源', 'キャラ', 'ストーリー', '公開')


def hoist_keys(text: str) -> str:
    """【見出し】の後ろに書かれた「一言: 〜」などの行を、頭の「キー: 値」の並びへ移す。
    （build.py は【見出し】のあとの行を、その見出しの文章として読むため）"""
    lines = text.split('\n')
    first = next((i for i, l in enumerate(lines) if l.startswith('【')), len(lines))
    head, body, moved = lines[:first], [], []
    keyre = re.compile(r'^(' + '|'.join(map(re.escape, HEAD_KEYS)) + r')\s*[:：]')
    for l in lines[first:]:
        (moved if keyre.match(l) else body).append(l)
    have = {keyre.match(l).group(1) for l in head if keyre.match(l)}
    for l in moved:
        k = keyre.match(l).group(1)
        v = l.split(':', 1)[-1].split('：', 1)[-1].strip()
        if k not in have and v:
            head.append(l)
    while head and not head[-1].strip():
        head.pop()
    return '\n'.join(head + [''] + body)


def set_key(text: str, key: str, value: str) -> str:
    """「キー: 値」行を書き換える。無ければ最初の【 】の前に足す。"""
    pat = re.compile(rf'^{re.escape(key)}\s*[:：].*$', re.M)
    if pat.search(text):
        return pat.sub(f'{key}: {value}', text, count=1)
    m = re.search(r'^【', text, re.M)
    i = m.start() if m else len(text)
    return text[:i] + f'{key}: {value}\n' + text[i:]


def get_key(text: str, key: str) -> str:
    m = re.search(rf'^{re.escape(key)}\s*[:：]\s*(.*)$', text, re.M)
    return m.group(1).strip() if m else ''


def lyrics_body(text: str) -> str:
    """歌詞.txt の頭の「曲名」「SUNOのURL」行を外す。"""
    lines = text.split('\n')
    if len(lines) > 1 and lines[1].strip().startswith('http'):
        lines = lines[2:]
    return '\n'.join(lines).strip('\n') + '\n'


def duration(p: Path):
    import subprocess
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)],
                           capture_output=True, text=True, check=True)
        return int(float(r.stdout.strip()))
    except Exception:
        return None


def cut30(src: Path, out: Path) -> bool:
    """フル音源は出さずに、先頭30秒（最後3秒フェード）の試聴だけを作る。"""
    import subprocess
    try:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-t', '30', '-af', 'afade=t=out:st=27:d=3',
                        '-b:a', '160k', str(out)], check=True)
        return True
    except Exception:
        return False


def pick_audio(d: Path):
    au = files(d, AUDIO)
    main = [p for p in au if '本番' in p.stem]
    if main:
        return main[0]
    mp3 = [p for p in au if p.suffix.lower() == '.mp3']
    return mp3[0] if len(mp3) == 1 else None


def main(song: str, out: str, force=False, full=False):
    song, out = Path(song), Path(out)
    name = song.name
    info_p = song / '06_info' / 'info.txt'
    if not info_p.is_file():
        sys.exit(f'info.txt がありません: {info_p}')
    info = hoist_keys(read(info_p))
    if not force and (re.search(r'[（(]非[)）]', name) or get_key(info, '公開') in ('いいえ', 'no', 'NO')):
        sys.exit(f'まだ公開しない曲なので止めました（--force で続行）: {name}')

    dst = out / '01_音楽_music' / name
    dst.mkdir(parents=True, exist_ok=True)
    notes = []

    jk = files(song / '02_ジャケット', IMAGE)
    if jk:
        shutil.copyfile(jk[0], dst / jk[0].name)
        info = set_key(info, 'ジャケット', jk[0].name)
    else:
        notes.append('ジャケットなし')

    au = pick_audio(song / '01_音源データ')
    if au:
        sec = duration(au)  # HP の試聴は30秒なので、曲の長さはここで元の音源から測る
        if sec:
            info = set_key(info, '長さ', str(sec))
        if full:
            shutil.copyfile(au, dst / au.name)
            info = set_key(info, '試聴', au.name)  # HP には先頭30秒の試聴が入る
            info = set_key(info, 'フル音源', f'{R2_BASE}/hpdata/01_音楽_music/{name}/{au.name}')
        else:
            prev = dst / (au.stem + '_試聴.mp3')
            if cut30(au, prev):
                info = set_key(info, '試聴', prev.name)
            else:
                notes.append('ffmpeg が無いので試聴を作れませんでした')
    else:
        notes.append('音源を1つに決められません（01_音源データ に「本番」を含む名前のファイルを1つ置いてください）')

    ly_p = song / '03_歌詞' / '歌詞.txt'
    if ly_p.is_file():
        (dst / '歌詞.txt').write_text(lyrics_body(read(ly_p)), encoding='utf-8')

    (dst / 'info.txt').write_text(strip_private(info), encoding='utf-8')

    imgs = files(song / '04_素材画像', IMAGE)
    if imgs:
        gdst = out / '02_画像_image' / name
        gdst.mkdir(parents=True, exist_ok=True)
        for p in imgs:
            shutil.copyfile(p, gdst / p.name)

    print(f'song={name}')
    print(f'images={len(imgs)}')
    for n in notes:
        print(f'warn={n}')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 2:
        sys.exit(__doc__)
    main(args[0], args[1], force='--force' in sys.argv, full='--full' in sys.argv)
