import importlib.util
from pathlib import Path
import unittest


spec = importlib.util.spec_from_file_location('blog_migration', Path(__file__).with_name('blog-migration.py'))
migration = importlib.util.module_from_spec(spec)
spec.loader.exec_module(migration)


class ConversionTests(unittest.TestCase):
    def test_rich_text_and_image(self):
        source = '<h2>Heading</h2><p>A <strong>bold</strong> <em>term</em> and <a href="/about-us/">link</a>.</p><ul><li>First</li><li>Second</li></ul><figure><img src="/picture.webp" alt="Meaningful"><figcaption>Caption</figcaption></figure>'
        body, assets, unsupported, links = migration.convert(source, 'https://www.oclaw.us/post/')
        self.assertEqual([b['style'] for b in body if b['_type'] == 'block'], ['h2', 'normal', 'normal', 'normal'])
        self.assertEqual([b['listItem'] for b in body if 'listItem' in b], ['bullet', 'bullet'])
        self.assertEqual(links, ['https://www.oclaw.us/about-us/'])
        self.assertEqual(assets, [{'url': 'https://www.oclaw.us/picture.webp', 'alt': 'Meaningful', 'caption': 'Caption', 'role': 'inline'}])
        self.assertEqual(unsupported, [])

    def test_embed_is_blocked_and_recorded(self):
        _, _, unsupported, _ = migration.convert('<figure><div><iframe src="https://example.com/video"></iframe></div></figure>', 'https://www.oclaw.us/post/')
        self.assertIn('iframe embed: https://example.com/video', unsupported)

    def test_youtube_figure_becomes_a_link_in_article_order(self):
        source = (
            '<p>Before</p><figure><div><iframe title="Student visas" '
            'src="https://www.youtube.com/embed/q0jhR1g2xjc?feature=oembed"></iframe></div>'
            '<figcaption>Video caption</figcaption></figure><p>After</p>'
        )
        body, assets, unsupported, links = migration.convert(source, 'https://www.oclaw.us/post/')
        self.assertEqual(assets, [])
        self.assertEqual(unsupported, [])
        self.assertEqual(links, ['https://www.youtube.com/watch?v=q0jhR1g2xjc'])
        self.assertEqual(
            [''.join(span['text'] for span in block['children']) for block in body],
            ['Before', 'Student visas — Video caption', 'After'],
        )
        self.assertEqual(body[1]['children'][0]['marks'], [body[1]['markDefs'][0]['_key']])


if __name__ == '__main__':
    unittest.main()
