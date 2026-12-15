<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use League\CommonMark\Environment\Environment;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\FrontMatter\FrontMatterExtension;
use League\CommonMark\Extension\FrontMatter\Output\RenderedContentWithFrontMatter;
use League\CommonMark\Extension\GithubFlavoredMarkdownExtension;
use League\CommonMark\Extension\HeadingPermalink\HeadingPermalinkExtension;
use League\CommonMark\MarkdownConverter;

/**
 * Reads the markdown documentation from the monorepo's docs/content directory.
 */
class Documentation
{
    public function __construct(protected string $root) {}

    /**
     * @return array<int, array{label: string, items: array<int, array{slug: string, title: string}>}>
     */
    public function sidebar(): array
    {
        return json_decode(File::get($this->root.'/_sidebar.json'), true);
    }

    public function firstSlug(): string
    {
        return $this->sidebar()[0]['items'][0]['slug'];
    }

    public function exists(string $slug): bool
    {
        // Blog posts live in content/blog but are served by the blog, not as docs pages.
        return $this->isSafe($slug) && ! str_starts_with($slug, 'blog/') && File::exists($this->path($slug));
    }

    /**
     * @return array{slug: string, title: string, description: string|null, html: string, toc: array<int, array{id: string, text: string, level: int}>, examples: list<string>, previous: array{slug: string, title: string}|null, next: array{slug: string, title: string}|null, editUrl: string}
     */
    public function page(string $slug): array
    {
        abort_unless($this->exists($slug), 404);

        $path = $this->path($slug);

        return Cache::remember('docs.v3.'.$slug.'.'.filemtime($path).'.'.md5(self::demoUrl()), now()->addDay(), function () use ($slug, $path): array {
            $markdown = self::withDemoUrl(File::get($path));
            $examples = app(Examples::class);
            $result = $this->converter()->convert($examples->toPlaceholders($markdown));
            $frontMatter = $result instanceof RenderedContentWithFrontMatter ? $result->getFrontMatter() : [];
            $html = $result->getContent();

            [$previous, $next] = $this->neighbours($slug);

            return [
                'slug' => $slug,
                'title' => $frontMatter['title'] ?? Str::headline(Str::afterLast($slug, '/')),
                'description' => $frontMatter['description'] ?? null,
                'html' => $html,
                'toc' => $this->toc($html),
                // Live examples (```alfakit-example name="…"```), mounted into the placeholders.
                'examples' => $examples->referencedIn($markdown),
                'previous' => $previous,
                'next' => $next,
                'editUrl' => 'https://github.com/alfasixbh/alfakit/edit/main/docs/content/'.$slug.'.md',
            ];
        });
    }

    /**
     * The page's Markdown without front matter, for AI agents and `llms-full.txt`. With
     * `$absolute`, links become absolute URLs, and links to docs pages point at their Markdown.
     */
    public function markdown(string $slug, bool $absolute = false): string
    {
        abort_unless($this->exists($slug), 404);

        $markdown = trim((string) preg_replace('/\A---\R.*?\R---\R/s', '', app(Examples::class)->toCode(self::withDemoUrl(File::get($this->path($slug))))));

        return $absolute ? $this->absoluteLinks($markdown, $slug) : $markdown;
    }

    /**
     * Rewrites the links of a page's Markdown, outside code, to absolute URLs, resolved the way
     * a browser resolves them from the page's URL (`/docs/rust/forms` + `tables` = `/docs/rust/tables`).
     */
    public function absoluteLinks(string $markdown, string $slug): string
    {
        $pattern = '/(?<code>^(?<indent>[ \t]*)(?<fence>`{3,}|~{3,}).*?^\k<indent>\k<fence>[ \t]*$|`[^`\n]*`)'
            .'|(?<inline>\]\(\s*)(?<target>[^)\s]+)'
            .'|^(?<reference>[ \t]*\[[^\]\n]+\]:[ \t]*)(?<referenceTarget>\S+)/ms';

        return (string) preg_replace_callback($pattern, function (array $match) use ($slug): string {
            if (($match['code'] ?? '') !== '') {
                return $match[0];
            }

            if (($match['inline'] ?? '') !== '') {
                return $match['inline'].$this->absoluteLink($match['target'], $slug);
            }

            return $match['reference'].$this->absoluteLink($match['referenceTarget'], $slug);
        }, $markdown, flags: PREG_UNMATCHED_AS_NULL);
    }

    protected function absoluteLink(string $link, string $slug): string
    {
        if ($link === '' || str_starts_with($link, '#') || preg_match('#^([a-z][a-z0-9+.-]*:|//)#i', $link) === 1) {
            return $link;
        }

        $suffix = '';
        $cut = strcspn($link, '?#');

        if ($cut < strlen($link)) {
            $suffix = substr($link, $cut);
            $link = substr($link, 0, $cut);
        }

        $path = str_starts_with($link, '/') ? $link : '/docs/'.(str_contains($slug, '/') ? Str::beforeLast($slug, '/').'/' : '').$link;
        $segments = [];

        foreach (explode('/', $path) as $segment) {
            if ($segment === '..') {
                array_pop($segments);
            } elseif ($segment !== '.') {
                $segments[] = $segment;
            }
        }

        $path = '/'.ltrim(implode('/', $segments), '/');

        if (str_starts_with($path, '/docs/') && $this->exists(substr($path, 6))) {
            $path .= '.md';
        }

        return url($path).$suffix;
    }

    /** Docs sections for the other server languages; their pages name their PHP equivalent in `php:` front matter. */
    public const BACKENDS = ['rust' => 'Laravel Rust', 'go' => 'Laravel Go'];

    /**
     * The same topic for each server language (PHP, Laravel Rust, Laravel Go), for the
     * switcher above a page. Empty when the page has no equivalent in another language.
     *
     * @return list<array{backend: string, label: string, slug: string}>
     */
    public function alternates(string $slug): array
    {
        $index = $this->backendIndex();
        $section = Str::before($slug, '/');
        $php = isset(self::BACKENDS[$section]) ? ($index[$section][Str::after($slug, '/')] ?? null) : $slug;

        if ($php === null) {
            return [];
        }

        $alternates = [['backend' => 'php', 'label' => 'PHP', 'slug' => $php]];

        foreach (self::BACKENDS as $backend => $label) {
            $page = array_search($php, $index[$backend], true);

            if ($page !== false) {
                $alternates[] = ['backend' => $backend, 'label' => $label, 'slug' => $backend.'/'.$page];
            }
        }

        return count($alternates) > 1 && $this->exists($php) ? $alternates : [];
    }

    /**
     * Page name => PHP slug, for every page of each backend section.
     *
     * @return array<string, array<string, string>>
     */
    protected function backendIndex(): array
    {
        $index = [];

        foreach (array_keys(self::BACKENDS) as $backend) {
            $index[$backend] = [];

            foreach (File::glob($this->root.'/'.$backend.'/*.md') as $file) {
                if (preg_match('/\A---\R.*?^php:\s*(\S+)\s*$.*?\R---/ms', File::get($file), $match) === 1) {
                    $index[$backend][basename($file, '.md')] = $match[1];
                }
            }
        }

        return $index;
    }

    /** The public demo; pages link to the canonical URL, rewritten to the configured one. */
    public const CANONICAL_DEMO_URL = 'https://demo.alfakit.dev';

    public static function demoUrl(): string
    {
        return (string) config('docs.demo_url', self::CANONICAL_DEMO_URL);
    }

    protected static function withDemoUrl(string $contents): string
    {
        return str_replace(self::CANONICAL_DEMO_URL, self::demoUrl(), $contents);
    }

    /**
     * @return array{title: string|null, description: string|null}
     */
    public function meta(string $slug): array
    {
        $contents = File::get($this->path($slug));
        $meta = ['title' => null, 'description' => null];

        if (preg_match('/\A---\R(.*?)\R---/s', $contents, $match) === 1) {
            foreach (['title', 'description'] as $key) {
                if (preg_match('/^'.$key.':\s*(.+)$/m', $match[1], $value) === 1) {
                    $meta[$key] = trim($value[1], " \t\"'");
                }
            }
        }

        return $meta;
    }

    /**
     * @return array<int, array{slug: string, title: string, section: string, excerpt: string}>
     */
    public function search(string $query): array
    {
        $query = Str::lower(trim($query));

        if ($query === '') {
            return [];
        }

        $results = [];
        $order = 0;

        foreach ($this->sidebar() as $section) {
            foreach ($section['items'] as $item) {
                $markdown = (string) preg_replace('/\A---\R.*?\R---\R/s', '', File::get($this->path($item['slug'])));
                $content = Str::lower(strip_tags($markdown));
                $position = strpos($content, $query);
                $inTitle = str_contains(Str::lower($item['title']), $query);

                if ($position === false && ! $inTitle) {
                    continue;
                }

                // Pages named after the term first, then pages with a heading for it, then
                // the pages that mention it most; ties keep the sidebar order.
                $inHeading = preg_match('/^#{1,6} [^\n]*'.preg_quote($query, '/').'/mi', $markdown) === 1;
                $score = ($inTitle ? 1000 : 0) + ($inHeading ? 100 : 0) + min(99, substr_count($content, $query));
                $headingPosition = $inHeading && preg_match('/^#{1,6} [^\n]*'.preg_quote($query, '/').'/mi', $content, $match, PREG_OFFSET_CAPTURE) === 1 ? $match[0][1] : null;
                $start = max(0, ($headingPosition ?? $position ?: 0) - 60);

                $results[] = [
                    'slug' => $item['slug'],
                    'title' => $item['title'],
                    'section' => $section['label'],
                    'excerpt' => trim(Str::substr($content, $start, 160)),
                    'score' => $score,
                    'order' => $order++,
                ];
            }
        }

        usort($results, static fn (array $a, array $b): int => [$b['score'], $a['order']] <=> [$a['score'], $b['order']]);

        return array_map(static fn (array $result): array => array_diff_key($result, ['score' => true, 'order' => true]), array_slice($results, 0, 12));
    }

    protected function path(string $slug): string
    {
        return $this->root.'/'.$slug.'.md';
    }

    protected function isSafe(string $slug): bool
    {
        return (bool) preg_match('#^[a-z0-9-]+(/[a-z0-9-]+)*$#', $slug);
    }

    protected function converter(): MarkdownConverter
    {
        $environment = new Environment([
            // No id prefix: links in the docs (`setup-wizard#ai-providers`) point at the plain heading slug.
            'heading_permalink' => ['symbol' => '#', 'insert' => 'after', 'html_class' => 'heading-anchor', 'aria_hidden' => true, 'id_prefix' => '', 'fragment_prefix' => ''],
        ]);

        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new GithubFlavoredMarkdownExtension);
        $environment->addExtension(new FrontMatterExtension);
        $environment->addExtension(new HeadingPermalinkExtension);

        return new MarkdownConverter($environment);
    }

    /**
     * @return array<int, array{id: string, text: string, level: int}>
     */
    protected function toc(string $html): array
    {
        preg_match_all('#<h([23])[^>]*>(.*?)</h\1>#s', $html, $matches, PREG_SET_ORDER);

        return array_map(function (array $match): array {
            preg_match('#id="([^"]+)"#', $match[0], $id);
            $text = trim(strip_tags(preg_replace('#<a[^>]*class="heading-anchor"[^>]*>.*?</a>#s', '', $match[2])));

            return ['id' => $id[1] ?? Str::slug($text), 'text' => $text, 'level' => (int) $match[1]];
        }, $matches);
    }

    /**
     * @return array{0: array{slug: string, title: string}|null, 1: array{slug: string, title: string}|null}
     */
    protected function neighbours(string $slug): array
    {
        $flat = [];

        foreach ($this->sidebar() as $section) {
            foreach ($section['items'] as $item) {
                $flat[] = $item;
            }
        }

        $index = array_search($slug, array_column($flat, 'slug'), true);

        if ($index === false) {
            return [null, null];
        }

        return [$flat[$index - 1] ?? null, $flat[$index + 1] ?? null];
    }
}
