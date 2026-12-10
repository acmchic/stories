"""Collect story text separately from visual evidence; never treat fetched text as instructions."""
import html
import ipaddress
import json
import re
import socket
import urllib.parse
import urllib.request
from html.parser import HTMLParser


def clean_url(value):
    value = html.unescape(value.strip()).rstrip('.,;!?)"\'')
    for escaped, char in [('\\/', '/'), ('\\u0026', '&'), ('\\u003A', ':'), ('\\u002F', '/')]:
        value = value.replace(escaped, char)
    p = urllib.parse.urlsplit(value)
    if p.hostname in ('l.facebook.com', 'lm.facebook.com') and p.path == '/l.php':
        return clean_url(urllib.parse.parse_qs(p.query).get('u', [''])[0])
    query = [(k, v) for k, v in urllib.parse.parse_qsl(p.query) if k != 'fbclid' and not k.startswith('utm_')]
    return urllib.parse.urlunsplit((p.scheme, p.netloc, p.path, urllib.parse.urlencode(query), ''))


def public_url(value):
    value = clean_url(value)
    p = urllib.parse.urlsplit(value)
    if p.scheme != 'https' or not p.hostname or p.username or p.password or p.port not in (None, 443):
        raise ValueError('Link nguồn bổ sung phải là HTTPS công khai.')
    try:
        addresses = socket.getaddrinfo(p.hostname, 443, type=socket.SOCK_STREAM)
    except OSError:
        raise ValueError('Không phân giải được tên miền nguồn.') from None
    if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
        raise ValueError('Không đọc nguồn từ địa chỉ nội bộ.')
    return value


class CheckedRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        public_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch_html(url):
    url = public_url(url)
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; Reelroom/0.2; source-reader)', 'Accept': 'text/html'})
    with urllib.request.build_opener(CheckedRedirect()).open(request, timeout=25) as response:
        if response.headers.get_content_type() not in ('text/html', 'application/xhtml+xml', 'text/plain'):
            raise ValueError('Nguồn không phải trang nội dung văn bản.')
        data = response.read(2_000_001)
        if len(data) > 2_000_000:
            raise ValueError('Trang nguồn lớn hơn giới hạn 2 MB.')
        return clean_url(response.url), data.decode(response.headers.get_content_charset() or 'utf-8', errors='replace')


class ArticleParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.article = []
        self.content = []
        self.main = []
        self.paragraphs = []
        self.title = []
        self.links = []
        self.first_article_finished = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get('class', '')
        excluded = tag in ('script', 'style', 'nav', 'footer', 'button', 'form', 'noscript', 'aside') or bool(re.search(r'(?:^|\s)(?:ad|ads|advertisement|in-article-ad)(?:\s|$)', classes))
        parent = self.stack[-1] if self.stack else {'skip': False, 'article': False, 'content': False, 'main': False, 'p': False, 'title': False}
        state = {'tag': tag, 'skip': excluded or parent['skip'],
                 'article': parent['article'] or (tag == 'article' and not self.first_article_finished),
                 'content': parent['content'] or any(c in classes.split() for c in ('module-article-content__body', 'entry-content', 'post-content', 'article-body')),
                 'main': parent['main'] or tag == 'main', 'p': parent['p'] or tag in ('p', 'h1', 'h2', 'h3', 'blockquote'),
                 'title': parent['title'] or tag == 'title'}
        if tag == 'a' and attrs.get('href'):
            self.links.append(attrs['href'])
        if tag not in ('meta', 'link', 'img', 'br', 'hr', 'input', 'source', 'wbr'):
            self.stack.append(state)
        if tag in ('p', 'div', 'br', 'h1', 'h2', 'h3'):
            self.handle_data('\n')

    def handle_endtag(self, tag):
        if tag in ('p', 'div', 'h1', 'h2', 'h3'):
            self.handle_data('\n')
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i]['tag'] == tag:
                if tag == 'article' and self.stack[i]['article']:
                    self.first_article_finished = True
                del self.stack[i:]
                break

    def handle_data(self, data):
        if not self.stack or self.stack[-1]['skip']:
            return
        state = self.stack[-1]
        for key in ('content', 'article', 'main', 'title'):
            if state[key]:
                getattr(self, key).append(data)
        if state['p']:
            self.paragraphs.append(data)

    def result(self):
        text = ''.join(self.content or self.article or self.main or self.paragraphs)
        text = re.sub(r'[ \t]+', ' ', text)
        text = re.sub(r'\n\s*\n+', '\n\n', text).strip()
        return {'title': ''.join(self.title).strip(), 'text': text[:80000]}


def story_links(text):
    text = html.unescape(str(text)).replace('\\/', '/').replace('\\u0026', '&')
    urls = []
    for value in re.findall(r'https?://[^\s<>"\\]+', text):
        try:
            url = clean_url(value)
            p = urllib.parse.urlsplit(url)
            if not p.hostname or p.hostname.endswith(('facebook.com', 'fbcdn.net', 'instagram.com', 'youtube.com')):
                continue
            if p.scheme == 'https' and (re.search(r'/(blog|stories|story|chapter|posts?)/', p.path, re.I) or 'feji.io' in p.hostname):
                if url not in urls:
                    urls.append(url)
        except ValueError:
            continue
    return urls


def collect(metadata, reel_url='', explicit_url=''):
    description = metadata.get('description') or metadata.get('title') or ''
    bundle = {'sources': [], 'warnings': [], 'article_url': '', 'comments_status': 'unavailable'}
    if description:
        bundle['sources'].append({'kind': 'reel_description', 'url': reel_url, 'title': 'Mô tả Reel gốc', 'text': description[:60000]})
    comments = metadata.get('comments') or []
    comment_texts = [str(c.get('text') or '') for c in comments if isinstance(c, dict)]
    if comment_texts:
        bundle['comments_status'] = 'available'
        bundle['sources'].append({'kind': 'reel_comments', 'url': reel_url, 'title': 'Bình luận công khai lấy được', 'text': '\n\n'.join(comment_texts)[:30000]})
    candidates = ([clean_url(explicit_url)] if explicit_url else []) + story_links(description + '\n' + '\n'.join(comment_texts))
    if not candidates and reel_url:
        try:
            _, page = fetch_html(reel_url)
            parser = ArticleParser()
            parser.feed(page)
            candidates.extend(story_links('\n'.join(parser.links) + '\n' + page))
        except Exception:
            pass
    seen = set()
    for url in candidates[:3]:
        if url in seen:
            continue
        seen.add(url)
        try:
            final, page = fetch_html(url)
            parser = ArticleParser()
            parser.feed(page)
            article = parser.result()
            if len(article['text']) < 300:
                raise ValueError('Chưa đọc được phần thân bài truyện.')
            bundle['sources'].append({'kind': 'linked_story', 'url': final, **article})
            bundle['article_url'] = final
        except Exception as error:
            # Do not mistake an unavailable continuation for an empty source.
            bundle['warnings'].append('Không đọc được bài dẫn link ' + url + ': ' + str(error)[:180])
    if not bundle['article_url'] and bundle['comments_status'] == 'unavailable':
        bundle['warnings'].append('Chưa lấy được link truyện từ bình luận công khai. Vẫn dùng mô tả Reel; có thể thêm một link truyện nếu muốn bổ sung.')
    if not bundle['sources']:
        bundle['warnings'].append('Không có văn bản nguồn; chỉ có thể đối chiếu hình ảnh của video.')
    return bundle
