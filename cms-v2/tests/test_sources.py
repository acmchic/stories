import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import pipeline
import providers
import sources
import store


class SourceTest(unittest.TestCase):
    def test_extracts_article_body_without_recommendations_ads_or_scripts(self):
        parser = sources.ArticleParser()
        parser.feed('<html><title>Chapter One</title><article><h1>Chapter One</h1><div class="module-article-content__body"><p>Victoria accused Emily.</p><div class="in-article-ad">Buy now</div><script>secret</script><p>Alexander requested evidence.</p></div><h2>Further Recommendations</h2><p>Different story</p></article></html>')
        result = parser.result()
        self.assertEqual(result['title'],'Chapter One')
        self.assertIn('Victoria accused Emily.', result['text'])
        self.assertIn('Alexander requested evidence.', result['text'])
        for noise in ('Buy now','secret','Different story','Further Recommendations'):
            self.assertNotIn(noise,result['text'])

    def test_discovers_comment_story_and_removes_tracking(self):
        metadata = {'description':'Alexander watched a recording.', 'comments':[{'text':'Read more https://story.example/blog/chapter-1?fbclid=tracking&utm_source=fb'}]}
        with patch.object(sources,'fetch_html',return_value=('https://story.example/blog/chapter-1','<article><p>'+('A source event. '*40)+'</p></article>')) as fetch:
            result = sources.collect(metadata,'https://www.facebook.com/reel/1')
        self.assertEqual(result['comments_status'],'available')
        self.assertEqual([s['kind'] for s in result['sources']],['reel_description','reel_comments','linked_story'])
        fetch.assert_called_once_with('https://story.example/blog/chapter-1')

    def test_blocked_article_preserves_reel_description(self):
        with patch.object(sources,'fetch_html',side_effect=ValueError('unavailable')):
            result = sources.collect({'description':'Story from the Reel.'},'https://www.facebook.com/reel/1','https://story.example/blog/chapter-1')
        self.assertEqual(result['sources'][0]['text'],'Story from the Reel.')
        self.assertTrue(result['warnings'])

    def test_private_network_sources_are_blocked(self):
        with patch.object(sources.socket,'getaddrinfo',return_value=[(2,1,6,'',('127.0.0.1',443))]):
            with self.assertRaises(ValueError):
                sources.public_url('https://internal.example/blog/chapter-1')
        with self.assertRaises(ValueError):
            sources.public_url('file:///etc/passwd')

    def test_codex_uses_isolated_readonly_schema_mode(self):
        response = {k:'Dữ kiện từ nguồn' for k in providers.REVIEW_KEYS+providers.EXTRA_KEYS}
        response['scene_notes'] = [{'id':'shot_001','description':'Quan sát','evidence':'Ảnh nguồn'}]
        def execute(args, **kwargs):
            Path(args[args.index('--output-last-message')+1]).write_text(json.dumps(response))
            self.assertIn('--ignore-user-config',args)
            self.assertEqual(args[args.index('--sandbox')+1],'read-only')
            self.assertIn('mô tả Reel',kwargs['input'])
            return subprocess.CompletedProcess(args,0,'','')
        with patch.object(providers.shutil,'which',return_value='/bin/codex'),patch.object(providers.subprocess,'run',side_effect=execute):
            result=providers.codex_read('Đọc mô tả Reel',{'source':'public'},[])
        self.assertEqual(result['summary'],'Dữ kiện từ nguồn')

    def test_automatic_read_collects_sources_selects_scene_and_prepares_prompt(self):
        with tempfile.TemporaryDirectory() as temp,patch.object(store,'DATA',Path(temp)),patch.object(pipeline,'DATA',Path(temp)):
            store.init()
            project = {'id':'123456789abc','title':'Reel mới','source_url':'https://www.facebook.com/reel/123',
                       'metadata':{'description':'Alexander watched Victoria threaten Emily.'},
                       'shots':[{'id':'shot_001','start':0,'end':3,'description':'','reviewed':False}],
                       'status':'review','review':{},'approved':False}
            store.save(project)
            report=pipeline.folder(project['id'])/'analysis/shots'
            report.mkdir(parents=True)
            (report/'shot_001.jpg').write_bytes(b'frame')
            bundle={'sources':[{'kind':'reel_description','text':'Original plot'}],'warnings':[]}
            response={k:'Nội dung tự đọc' for k in providers.REVIEW_KEYS+providers.EXTRA_KEYS}
            response.update(selected_shot='shot_001',video_prompt='15-second teaser from the source.',scene_notes=[{'id':'shot_001','description':'Người đàn ông xem màn hình.','evidence':'Màn hình trong ảnh.'}])
            with patch.object(pipeline.sources,'collect',return_value=bundle),patch.object(providers,'read_source',return_value=response) as read,patch.object(providers,'reader_engine',return_value='codex'):
                pipeline.ai_read(project['id'])
            result=store.get(project['id'])
            self.assertEqual(result['status'],'review')
            self.assertFalse(result['approved'])
            self.assertEqual(result['selected_shot'],'shot_001')
            self.assertTrue(result['shots'][0]['ai_checked'])
            self.assertEqual(result['analysis_draft']['prompt'],'15-second teaser from the source.')
            self.assertEqual(read.call_args.args[3],bundle)
            self.assertEqual(result['review']['characters'],'Nội dung tự đọc')


if __name__=='__main__':
    unittest.main()
