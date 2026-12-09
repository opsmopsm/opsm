# -*- coding: utf-8 -*-
"""GitHubの投稿フォーム（Issue）の中身を hpdata/01_音楽_music/ の曲フォルダに書き込む。

    python from_issue.py <hpdataフォルダ> <issue本文のファイル>

同じタイトルの曲があれば、フォームで書いた項目だけ上書きする。
画像は webp（長辺1200）に、長いmp3は30秒の試聴にしてから保存する（元の大きいファイルは置かない）。
結果は標準出力に「folder=...」などの行で出す。
"""
import datetime
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import DIR_MUSIC, file_md5, parse_entries, read_text  # noqa: E402

# フォームの見出し → info.txt のキー
FIELDS = {
    'タイトル': 'タイトル', 'よみ': 'よみ', '公開日': '日付', '一言': '一言', '概要': '紹介文',
    'ジャケット画像': '_cover', '音楽データ': '_audio', '歌詞': '_lyrics', 'SUNOリンク': 'Suno',
    'フル音源リンク': 'フル音源', 'MVリンク': 'MV', 'キャラクター': 'キャラ', 'ストーリー': 'ストーリー',
    'その他リンク': 'リンク', 'タグ': 'タグ', 'イベント': 'イベント',
}
# info.txt に書く順番（【】で書く項目は SECS）
ORDER = ['タイトル', 'よみ', '日付', 'タグ', 'イベント', '一言', 'シリーズ', 'ストーリー', 'ジャケット', '試聴', '長さ',
         'Suno', 'フル音源', 'MV', 'キャラ', 'ID']
SECS = ['紹介文', 'リンク']
ATT_RE = re.compile(r'https://github\.com/user-attachments/(?:assets|files)/[^\s)"\'<>]+')


def parse_form(body):
    out = {}
    for m in re.finditer(r'^### (.+?)\s*\n(.*?)(?=^### |\Z)', body, re.S | re.M):
        label, val = m.group(1).strip(), m.group(2).strip()
        if val == '_No response_':
            val = ''
        for k, v in FIELDS.items():
            if label.startswith(k):
                out[v] = val
    return out


def download(url, dest_dir):
    req = urllib.request.Request(url, headers={'User-Agent': 'hp-build'})
    try:
        with urllib.request.urlopen(req) as r:
            data = r.read()
    except Exception:  # noqa: BLE001  公開リポジトリでなければ鍵つきでもう一度
        tok = os.environ.get('GH_TOKEN')
        if not tok:
            raise
        req.add_header('Authorization', 'token ' + tok)
        with urllib.request.urlopen(req) as r:
            data = r.read()
    name = os.path.basename(url.split('?')[0])
    p = os.path.join(dest_dir, name)
    with open(p, 'wb') as f:
        f.write(data)
    return p, data[:16]


def kind_of(head, path):
    ext = os.path.splitext(path)[1].lower()
    if head[:8] == b'\x89PNG\r\n\x1a\n' or head[:2] == b'\xff\xd8' or head[:4] == b'GIF8' or \
            (head[:4] == b'RIFF' and head[8:12] == b'WEBP') or ext in ('.png', '.jpg', '.jpeg', '.gif', '.webp'):
        return 'img'
    if head[:3] == b'ID3' or head[:2] in (b'\xff\xfb', b'\xff\xf3', b'\xff\xf2') or \
            (head[:4] == b'RIFF' and head[8:12] == b'WAVE') or ext in ('.mp3', '.wav', '.m4a'):
        return 'audio'
    return None


def save_image(src, dst_dir):
    from PIL import Image
    im = Image.open(src)
    im.thumbnail((1200, 1200))
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA')
    tmp = os.path.join(dst_dir, '_tmp.webp')
    im.save(tmp, 'WEBP', quality=82)
    name = 'cover_%s.webp' % file_md5(tmp)[:8]
    os.replace(tmp, os.path.join(dst_dir, name))
    return name


def save_audio(src, dst_dir):
    dur = None
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src],
                           capture_output=True, text=True, check=True)
        dur = int(round(float(r.stdout.strip())))
    except Exception:
        pass
    dst = os.path.join(dst_dir, '_tmp.mp3')
    if dur and dur > 45:
        start = 30 if dur > 75 else 0
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(start), '-t', '30', '-i', src,
                        '-af', 'afade=t=in:d=1,afade=t=out:st=28:d=2', '-b:a', '64k', dst], check=True)
    else:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-b:a', '96k', dst], check=True)
    name = 'audio_%s.mp3' % file_md5(dst)[:8]
    os.replace(dst, os.path.join(dst_dir, name))
    return name, dur


def find_song(music, title):
    for d in sorted(os.listdir(music)):
        p = os.path.join(music, d, 'info.txt')
        if d.startswith(('_', '.')) or not os.path.isfile(p):
            continue
        es = parse_entries(read_text(p))
        t = es[0]['keys'].get('タイトル') if es else ''
        if (t or re.sub(r'^\d{6}_', '', d)) == title:
            return os.path.join(music, d), es[0]
    return None, None


def write_info(path, keys, secs):
    L = []
    for k in ORDER + [k for k in keys if k not in ORDER]:
        if k in keys:
            if k == 'ID':
                L.append('# ↓サイトの中で使う番号。変えないでください（新しい曲は空でOK）')
            L.append('%s: %s' % (k, keys[k]))
    for n, v in [(n, secs[n]) for n in SECS if n in secs] + [(n, v) for n, v in secs.items() if n not in SECS]:
        L += ['', '【%s】' % n, v]
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(L).rstrip('\n') + '\n')


def main():
    root, body_path = sys.argv[1], sys.argv[2]
    form = parse_form(read_text(body_path))
    title = re.sub(r'^曲[:：]\s*', '', form.get('タイトル', '')).strip()
    if not title:
        print('error=タイトルがありません')
        sys.exit(1)
    music = os.path.join(root, DIR_MUSIC)
    folder, old = find_song(music, title)
    is_new = folder is None
    keys, secs = {}, {}
    if old:
        keys = dict(old['keys'])
        secs = dict(old['secs'])
    else:
        date = form.get('日付') or datetime.date.today().isoformat()
        m = re.match(r'^(\d{4})-(\d\d)(?:-(\d\d))?', date)
        ymd = (m.group(1)[2:] + m.group(2) + (m.group(3) or '00')) if m else datetime.date.today().strftime('%y%m%d')
        safe = re.sub(r'[\\/:*?"<>|\s]', '_', title).strip('._')[:40] or 'song'
        folder = os.path.join(music, ymd + '_' + safe)
        os.makedirs(folder, exist_ok=True)
        keys = {'タイトル': title, '日付': date, 'ID': ''}

    changed = []
    for k, v in form.items():
        if not v or k.startswith('_') or k == 'タイトル':
            continue
        if k in SECS:
            secs[k] = v
        else:
            keys[k] = '、'.join(x.strip() for x in v.split('\n') if x.strip()) if k == 'MV' else v.replace('\n', ' ')
        changed.append(k)

    if form.get('_lyrics'):
        with open(os.path.join(folder, '歌詞.txt'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(form['_lyrics'].replace('\r\n', '\n').strip('\n') + '\n')
        changed.append('歌詞')

    tmp = tempfile.mkdtemp()
    for field, want in (('_cover', 'img'), ('_audio', 'audio')):
        for url in ATT_RE.findall(form.get(field, '')):
            try:
                p, head = download(url, tmp)
            except Exception as ex:  # noqa: BLE001
                print('warn=添付を取れませんでした: %s (%s)' % (url, ex))
                continue
            k = kind_of(head, p)
            if k == 'img' and want == 'img':
                keys['ジャケット'] = save_image(p, folder)
                changed.append('ジャケット')
                break
            if k == 'audio' and want == 'audio':
                name, dur = save_audio(p, folder)
                keys['試聴'] = name
                if dur:
                    keys['長さ'] = str(dur)
                changed.append('音楽データ')
                break
            print('warn=画像/mp3として読めない添付がありました: ' + url)
    shutil.rmtree(tmp, ignore_errors=True)

    write_info(os.path.join(folder, 'info.txt'), keys, secs)
    print('folder=' + os.path.relpath(folder, root).replace(os.sep, '/'))
    print('title=' + title)
    print('mode=' + ('new' if is_new else 'update'))
    print('changed=' + '・'.join(dict.fromkeys(changed)))


if __name__ == '__main__':
    main()
