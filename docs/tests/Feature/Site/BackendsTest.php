<?php

// Page rendering is tested without the built assets.
beforeEach(fn () => $this->withoutVite());

use App\Support\Documentation;
use App\Support\Site\Backends;

/**
 * The JSON-LD of a page's first response.
 *
 * @return array<string, mixed>
 */
function pageJsonLd(string $html): array
{
    preg_match('#<script type="application/ld\+json">(.*?)</script>#s', $html, $match);

    return json_decode($match[1] ?? '', true) ?? [];
}

it('renders the Rust and Go landing pages with their quick start and FAQ', function (string $slug, string $framework) {
    $this->get('/'.$slug)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('site/backend')
            ->where('backend.slug', $slug)
            ->where('backend.framework', $framework)
            ->where('seo.canonical', url('/'.$slug))
            ->where('seo.title', fn (string $title) => str_starts_with($title, 'AlfaKit for '.$framework))
            ->has('backend.quickStart', 6)
            ->has('backend.docs', count(glob(base_path("content/{$slug}/*.md")) ?: []))
            ->has('backend.faq', count(Backends::get($slug)['faq']))
            ->has('other', 1));
})->with([
    ['rust', 'Laravel Rust'],
    ['go', 'Laravel Go'],
]);

it('sends SoftwareSourceCode and FAQPage JSON-LD that matches the visible FAQ', function (string $slug) {
    $backend = Backends::get($slug);
    $data = pageJsonLd((string) $this->get('/'.$slug)->assertOk()->getContent());
    $graph = collect($data['@graph'] ?? [])->keyBy('@type');

    expect($data['@context'] ?? null)->toBe('https://schema.org')
        ->and($graph->get('SoftwareSourceCode'))->toMatchArray([
            'name' => 'AlfaKit for '.$backend['framework'],
            'codeRepository' => $backend['repository'],
            'url' => url('/'.$slug),
        ])
        ->and($graph->get('SoftwareSourceCode')['programmingLanguage']['name'])->toBe($backend['language']);

    $questions = $graph->get('FAQPage')['mainEntity'];

    expect($questions)->toHaveCount(count($backend['faq']));

    foreach ($backend['faq'] as $index => $item) {
        expect($questions[$index]['@type'])->toBe('Question')
            ->and($questions[$index]['name'])->toBe($item['question'])
            ->and($questions[$index]['acceptedAnswer']['text'])->toBe($item['answer']);
    }
})->with(['rust', 'go']);

it('answers whether there is a Filament for each port', function () {
    expect(collect(Backends::get('rust')['faq'])->pluck('question'))->toContain('Is there a Filament for Laravel Rust?')
        ->and(collect(Backends::get('go')['faq'])->pluck('question'))->toContain('Is there a Filament for Laravel Go?', 'How do I build an admin panel in Laravel Go?');
});

it('puts the landing pages and the Rust and Go docs in the sitemap', function () {
    $content = (string) $this->get('/sitemap.xml')->assertOk()->getContent();

    foreach (['/rust', '/go', '/docs/rust/introduction', '/docs/rust/parity', '/docs/go/installation', '/docs/go/parity', '/blog/alfakit-for-laravel-rust-and-go'] as $path) {
        expect($content)->toContain('<loc>'.url($path).'</loc>');
    }
});

it('lists the ports, their pages and their answers in llms.txt', function () {
    expect($this->get('/llms.txt')->assertOk()->getContent())
        ->toContain('## Laravel Rust (beta)')
        ->toContain('## Laravel Go (beta)')
        ->toContain(url('/docs/rust/installation.md'))
        ->toContain(url('/docs/go/parity.md'))
        ->toContain('[AlfaKit for Laravel Rust]('.url('/rust.md').')')
        ->toContain('[AlfaKit for Laravel Go]('.url('/go.md').')')
        ->toContain('## Answers')
        ->toContain('**Is there a Filament for Laravel Go?**');
});

it('includes the Rust and Go pages and answers in llms-full.txt', function () {
    expect($this->get('/llms-full.txt')->assertOk()->getContent())
        ->toContain('<!-- '.url('/docs/rust/forms').' -->')
        ->toContain('<!-- '.url('/docs/go/forms').' -->')
        ->toContain('# AlfaKit for Laravel Rust: questions and answers')
        ->toContain('### How do I build an admin panel in Laravel Go?');

    $this->get('/docs/rust/installation.md')->assertOk()->assertSee('# Installing AlfaKit for Laravel Rust', false);
    $this->get('/docs/go/parity.md')->assertOk()->assertSee('# Laravel Go feature parity with AlfaKit for PHP', false);
});

it('lists every Rust and Go page in the sidebar with a PHP equivalent that exists', function (string $backend) {
    $docs = app(Documentation::class);
    $section = collect($docs->sidebar())->firstWhere('label', Documentation::BACKENDS[$backend].' (beta)');
    $files = array_map(fn (string $file): string => $backend.'/'.basename($file, '.md'), glob(base_path("content/{$backend}/*.md")) ?: []);

    expect($section)->not->toBeNull()
        ->and(collect($section['items'])->pluck('slug')->sort()->values()->all())->toBe(collect($files)->sort()->values()->all());

    foreach ($files as $slug) {
        $alternates = $docs->alternates($slug);

        if (str_ends_with($slug, '/parity')) {
            expect($alternates)->toBe([]);

            continue;
        }

        expect($alternates)->not->toBeEmpty("{$slug} has no PHP equivalent")
            ->and($alternates[0]['backend'])->toBe('php')
            ->and($docs->exists($alternates[0]['slug']))->toBeTrue();
    }
})->with(['rust', 'go']);

it('switches between PHP, Laravel Rust and Laravel Go on the same topic', function () {
    $this->get('/docs/forms/fields')->assertInertia(fn ($page) => $page
        ->where('backends.0.slug', 'forms/fields')
        ->where('backends.1.slug', 'rust/forms')
        ->where('backends.2.slug', 'go/forms'));

    $this->get('/docs/go/tables')->assertInertia(fn ($page) => $page
        ->where('backends.0.slug', 'tables/columns')
        ->where('backends.2.slug', 'go/tables'));

    $this->get('/docs/panels/tenancy')->assertInertia(fn ($page) => $page->where('backends', []));
});

it('puts the port sections before the PHP pages in llms.txt and labels the PHP facts', function () {
    $content = (string) $this->get('/llms.txt')->assertOk()->getContent();

    expect(substr_count($content, '## Laravel Rust (beta)'))->toBe(1)
        ->and(substr_count($content, '## Laravel Go (beta)'))->toBe(1)
        ->and(strpos($content, '## Laravel Rust (beta)'))->toBeLessThan(strpos($content, '## Getting started'))
        ->and(strpos($content, '## Laravel Go (beta)'))->toBeLessThan(strpos($content, '## Getting started'))
        ->and($content)->toContain('Key facts for agents (PHP package only)')
        ->toContain(url('/llms-rust.txt'))
        ->toContain(url('/llms-go.txt'))
        ->toContain('https://docs.rs/alfakit')
        ->toContain('https://pkg.go.dev/github.com/alfasixbh/alfakit-go');
});

it('serves one file per port with only that port\'s pages', function (string $slug, string $other) {
    $content = (string) $this->get('/llms-'.$slug.'.txt')->assertOk()->assertHeader('Content-Type', 'text/plain; charset=UTF-8')->getContent();

    foreach (glob(base_path("content/{$slug}/*.md")) ?: [] as $file) {
        expect($content)->toContain('<!-- '.url('/docs/'.$slug.'/'.basename($file, '.md')).' -->');
    }

    expect($content)->not->toContain('<!-- '.url('/docs/'.$other.'/'))
        ->not->toContain('<!-- '.url('/docs/getting-started/'))
        ->toContain('Laravel CLI');
})->with([
    ['rust', 'go'],
    ['go', 'rust'],
]);

it('serves the landing pages as Markdown with every page of the port', function (string $slug) {
    $content = (string) $this->get('/'.$slug.'.md')->assertOk()->assertHeader('Content-Type', 'text/markdown; charset=UTF-8')->getContent();

    expect($content)->toStartWith('# AlfaKit for '.Backends::get($slug)['framework'])
        ->toContain('## Quick start')
        ->toContain('laravel --version');

    foreach (glob(base_path("content/{$slug}/*.md")) ?: [] as $file) {
        expect($content)->toContain(url('/docs/'.$slug.'/'.basename($file, '.md').'.md'));
    }

    $this->get('/docs/'.$slug.'/index.md')->assertStatus(301)->assertRedirect('/'.$slug.'.md');
    $this->get('/docs/'.$slug)->assertStatus(301)->assertRedirect('/'.$slug);
})->with(['rust', 'go']);

it('links every docs page of the port from its landing page', function (string $slug) {
    $hrefs = collect(Backends::get($slug)['docs'])->pluck('href');

    foreach (glob(base_path("content/{$slug}/*.md")) ?: [] as $file) {
        expect($hrefs)->toContain('/docs/'.$slug.'/'.basename($file, '.md'));
    }
})->with(['rust', 'go']);
