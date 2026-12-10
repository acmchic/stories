import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from unittest.mock import patch

import app
import pipeline
import providers
import store


class StudioTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.old_data = store.DATA
        store.DATA = Path(self.tmp.name)
        self.patch_data = patch.object(pipeline, 'DATA', store.DATA)
        self.patch_data.start()
        store.init()
        self.server = app.ThreadingHTTPServer(('127.0.0.1', 0), app.Handler)
        app.PORT = self.server.server_port
        self.base = f'http://127.0.0.1:{app.PORT}'
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.patch_data.stop()
        store.DATA = self.old_data
        self.tmp.cleanup()

    def request(self, route, data=None, headers=None, method=None):
        body = json.dumps(data).encode() if data is not None else None
        req = urllib.request.Request(self.base + route, data=body, headers={'Content-Type':'application/json', **(headers or {})}, method=method)
        try:
            with urllib.request.urlopen(req) as response:
                return response.status, json.load(response)
        except urllib.error.HTTPError as error:
            with error:
                return error.code, json.load(error)

    def project(self):
        return app.create_project('Nguồn thử', 'https://www.facebook.com/reel/123')

    def prepare(self):
        p = self.project()
        review = {k: 'Dữ kiện đã quan sát từ nguồn' for k in ('summary','characters','setting','twist','opening','uncertainties')}
        shots = [{'id':'shot_001','start':0,'end':3,'description':'Một người bước đến cửa.','evidence':'Khung hình nguồn','reviewed':False}]
        return store.update(p['id'], review=review, shots=shots, selected_shot='shot_001', status='review')

    def test_review_approval_plan_and_invalidation(self):
        p = self.prepare()
        route = '/api/projects/' + p['id']
        self.assertEqual(self.request(route+'/plan', {})[0], 400)
        self.assertEqual(self.request(route+'/approve', {})[0], 400)
        p['shots'][0]['reviewed'] = True
        p['blog_url'] = 'https://example.com/part-1'
        payload = {k:p[k] for k in ('review','shots','selected_shot','blog_url')}
        self.assertEqual(self.request(route+'/review',payload)[0],200)
        self.assertEqual(self.request(route+'/approve',{})[0],200)
        status, result = self.request(route+'/plan',{})
        self.assertEqual(status,200)
        self.assertIn('Một người bước đến cửa.', result['plan']['prompt'])
        self.assertIn('example.com/part-1', result['plan']['comment'])
        self.assertEqual(self.request(route+'/generate',{'accept_cost':True})[0],400)
        payload['review']['summary'] = 'Đã sửa nội dung nguồn sau khi duyệt'
        status, result = self.request(route+'/review',payload)
        self.assertEqual(status,200)
        self.assertFalse(result['approved'])
        self.assertIsNone(result['plan'])

    def test_single_approval_uses_ai_scene_and_prepared_prompt(self):
        p = self.prepare()
        p['shots'][0]['ai_checked'] = True
        proposal = {'prompt':'A source-specific cinematic teaser, exactly 15 seconds.',
                    'hook':'Câu hook từ nguồn','caption':'Caption từ nguồn','comment':'',
                    'source_shot':'shot_001','duration':15,'aspect_ratio':'9:16'}
        store.update(p['id'], shots=p['shots'], analysis_draft=proposal)
        route = '/api/projects/'+p['id']
        status, result = self.request(route+'/approve',{})
        self.assertEqual(status,200)
        self.assertTrue(result['approved'])
        self.assertEqual(result['plan']['prompt'],proposal['prompt'])
        self.assertFalse(result['shots'][0]['reviewed'])
        payload = {k:result[k] for k in ('review','shots','selected_shot')}
        payload['blog_url'] = 'https://myblog.example/part-1'
        status, result = self.request(route+'/review',payload)
        self.assertEqual(status,200)
        self.assertTrue(result['approved'])
        self.assertIn('myblog.example',result['plan']['comment'])
        self.assertEqual(result['plan']['prompt'],proposal['prompt'])

    def test_url_intake_launches_analysis_without_title_or_manual_fields(self):
        with patch.object(app,'launch',side_effect=lambda project_id,job:store.update(project_id,status='processing',active_job=job)) as launch:
            status, result = self.request('/api/projects',{'source_url':'https://www.facebook.com/reel/123'})
        self.assertEqual(status,202)
        self.assertEqual(result['active_job'],'analysis')
        self.assertEqual(result['title'],'Reel chưa đặt tên')
        launch.assert_called_once()

    def test_settings_never_return_secrets_and_file_mode(self):
        status, result = self.request('/api/settings', {'text_key':'sensitive-key','fal_key':'fal-secret','text_base_url':'https://api.openai.com/v1'})
        self.assertEqual(status,200)
        self.assertTrue(result['has_text_key'])
        self.assertNotIn('sensitive-key',json.dumps(result))
        self.assertNotIn('fal-secret',json.dumps(self.request('/api/settings')[1]))
        self.assertEqual((store.DATA/'settings.json').stat().st_mode & 0o777,0o600)
        self.request('/api/settings',{'text_key':''})
        self.assertEqual(store.settings()['text_key'],'sensitive-key')
        self.request('/api/settings',{'clear_text_key':True})
        self.assertEqual(store.settings()['text_key'],'')

    def test_untrusted_origin_and_source_urls(self):
        self.assertEqual(self.request('/api/projects',{'title':'x'}, {'Origin':'https://evil.example'})[0],400)
        for url in ['http://facebook.com/reel/1','https://facebook.com.evil.test/reel/1','https://127.0.0.1/','file:///tmp/a','https://user:pass@facebook.com/reel/1']:
            with self.assertRaises(ValueError):
                pipeline.source_url(url)
        self.assertEqual(pipeline.source_url('https://www.facebook.com/reel/123'),'https://www.facebook.com/reel/123')

    def test_file_ranges_and_traversal(self):
        p = self.project()
        path = pipeline.folder(p['id'])
        (path/'source.mp4').write_bytes(b'0123456789')
        route = '/api/projects/'+p['id']+'/files/'
        req = urllib.request.Request(self.base+route+'source.mp4',headers={'Range':'bytes=2-5'})
        with urllib.request.urlopen(req) as response:
            self.assertEqual(response.status,206)
            self.assertEqual(response.read(),b'2345')
        self.assertEqual(self.request(route+'../../settings.json')[0],403)

    def test_fal_contract_and_resume_without_second_submission(self):
        with patch.object(providers,'settings',return_value={'fal_key':'test-key'}),patch.object(providers,'api_json',return_value={'request_id':'r'}) as call:
            providers.fal_submit('approved prompt','720p')
            url,payload,headers=call.call_args.args
            self.assertEqual(url,'https://queue.fal.run/wan/v2.6/text-to-video')
            self.assertEqual(payload['duration'],'15')
            self.assertEqual(payload['aspect_ratio'],'9:16')
            self.assertTrue(payload['multi_shots'])
        p=self.prepare()
        store.update(p['id'],generation={'request_id':'existing','status_url':'https://queue.fal.run/wan/requests/r/status','response_url':'https://queue.fal.run/wan/requests/r'})
        with patch.object(providers,'fal_submit') as submit,patch.object(providers,'fal_fetch',side_effect=[{'status':'COMPLETED'},{'video':{'url':'https://v.fal.media/result.mp4'}}]):
            pipeline.render(p['id'])
            submit.assert_not_called()
        self.assertEqual(store.get(p['id'])['generation']['status'],'completed')

    def test_ambiguous_submission_is_not_retried_automatically(self):
        p=self.prepare()
        store.update(p['id'],approved=True,plan={'prompt':'approved prompt'})
        with patch.object(providers,'fal_submit',side_effect=ValueError('timeout')):
            with self.assertRaisesRegex(ValueError,'Chưa xác nhận'):
                pipeline.render(p['id'])
        self.assertEqual(store.get(p['id'])['generation']['status'],'submission_unknown')
        with self.assertRaises(ValueError):
            app.launch(p['id'],'render')

    def test_recovery_does_not_requeue_paid_jobs(self):
        p=self.prepare()
        store.update(p['id'],status='processing',generation={'status':'submitting'})
        app.recover()
        result=store.get(p['id'])
        self.assertEqual(result['status'],'error')
        self.assertEqual(result['generation']['status'],'submission_unknown')

    def test_busy_project_rejects_edits(self):
        p=self.prepare()
        app.ACTIVE.add(p['id'])
        try:
            self.assertEqual(self.request('/api/projects/'+p['id']+'/review',{})[0],400)
        finally:
            app.ACTIVE.discard(p['id'])


if __name__=='__main__':
    unittest.main()
