<?php

namespace App\Http\Controllers;

use App\Support\Documentation;
use App\Support\Site\Backends;
use Illuminate\Http\Response;

/**
 * Machine-readable documentation for AI agents, following https://llmstxt.org:
 * `/llms.txt` (an index), `/llms-full.txt` (every page), `/llms-rust.txt` and `/llms-go.txt`
 * (one server port's pages), `/rust.md` and `/go.md` (the ports' landing pages) and
 * `/docs/{page}.md` (one page). Links inside the Markdown are made absolute.
 */
class LlmsController
{
    public function __construct(private readonly Documentation $docs) {}

    public function index(): Response
    {
        $lines = [
            '# AlfaKit',
            '',
            '> AlfaKit by Alfa Six (`alfasix/alfakit`) is an admin panel builder for Laravel 13: define panels, resources, forms, tables, actions, infolists and widgets in PHP and render them with React, Vue or Svelte through Inertia and shadcn components. It supports many languages, right-to-left layouts, every currency and six themes. Beta ports of the server side exist for Laravel Rust and Laravel Go.',
            '',
            'This index covers three server languages. Find yours first and stay in its pages: the APIs differ.',
            '',
            '- **PHP (Laravel 13):** the "PHP package" sections below.',
        ];

        foreach (Backends::all() as $backend) {
            $lines[] = '- **'.$backend['framework'].' (beta):** the "'.$backend['framework'].' (beta)" section right below, or only its pages in one file: ['.url('/llms-'.$backend['slug'].'.txt').']('.url('/llms-'.$backend['slug'].'.txt').').';
        }

        $lines[] = '';
        $sections = $this->docs->sidebar();

        foreach (Backends::all() as $backend) {
            $section = $this->backendSection($sections, $backend['slug']);

            $lines[] = '## '.$backend['framework'].' (beta)';
            $lines[] = '';
            $lines[] = $backend['agentFacts'];
            $lines[] = '';
            $lines[] = '- [All '.$backend['framework'].' pages in one file]('.url('/llms-'.$backend['slug'].'.txt').')';
            $lines[] = '- [AlfaKit for '.$backend['framework'].']('.url('/'.$backend['slug'].'.md').'): '.$backend['summary'];

            foreach ($section['items'] ?? [] as $item) {
                $lines[] = $this->indexLine($item);
            }

            $lines[] = '';
        }

        $lines[] = '## PHP package: key facts';
        $lines[] = '';
        $lines[] = 'Key facts for agents (PHP package only): PHP namespace `AlfaSix\\Alfakit`; npm packages `@alfakit/core`, `@alfakit/react`, `@alfakit/vue`, `@alfakit/svelte`; code lives in `app/Alfakit` and `app/Providers/Alfakit`; generators are `php artisan make:alfakit-*`. All logic runs in PHP; renderers only display JSON schemas. Laravel Boost users get guidelines and skills automatically (`php artisan boost:install`); other agents can run `php artisan alfakit:ai` to write AGENTS.md, CLAUDE.md, Cursor rules or Copilot instructions.';
        $lines[] = '';
        $lines[] = '- [Full documentation in one file]('.url('/llms-full.txt').'): every page of every section, PHP first.';
        $lines[] = '';

        foreach ($sections as $section) {
            if ($this->sectionBackend($section) !== null) {
                continue;
            }

            $lines[] = '## '.$section['label'];
            $lines[] = '';

            foreach ($section['items'] as $item) {
                $lines[] = $this->indexLine($item);
            }

            $lines[] = '';
        }

        $lines[] = '## Answers';
        $lines[] = '';

        foreach (Backends::all() as $backend) {
            foreach ($backend['faq'] as $item) {
                $lines[] = '- **'.$item['question'].'** '.$item['answer'].' ([more]('.url('/'.$backend['slug'].'.md').'))';
            }
        }

        $lines[] = '';

        return $this->text(implode("\n", $lines));
    }

    public function full(): Response
    {
        $ports = implode(', ', array_map(fn (array $backend): string => $backend['framework'].': '.url('/llms-'.$backend['slug'].'.txt'), Backends::all()));
        $parts = ["# AlfaKit documentation\n\nSource: ".url('/docs')."\n\nEvery page, PHP first. Only one server port's pages: {$ports}.\n"];

        foreach ($this->docs->sidebar() as $section) {
            foreach ($section['items'] as $item) {
                $parts[] = $this->fullPage($item['slug']);
            }
        }

        foreach (Backends::all() as $backend) {
            $parts[] = $this->faq($backend);
        }

        return $this->text(implode("\n\n", $parts));
    }

    /**
     * `/llms-rust.txt` and `/llms-go.txt`: the landing page and every page of one port.
     */
    public function backend(string $backend): Response
    {
        $data = Backends::get($backend);
        $section = $this->backendSection($this->docs->sidebar(), $backend);
        $parts = ['# AlfaKit for '.$data['framework']." documentation (beta)\n\nSource: ".url('/'.$backend)."\n\n".$data['agentFacts']."\n", $this->landing($backend)];

        foreach ($section['items'] ?? [] as $item) {
            $parts[] = $this->fullPage($item['slug']);
        }

        $parts[] = $this->faq($data);

        return $this->text(implode("\n\n---\n\n", $parts));
    }

    /**
     * `/rust.md` and `/go.md`: the landing page as Markdown, with every docs page of the port.
     */
    public function backendPage(string $backend): Response
    {
        return $this->text($this->landing($backend), 'text/markdown');
    }

    public function page(string $slug): Response
    {
        return $this->text($this->docs->markdown($slug, absolute: true), 'text/markdown');
    }

    /**
     * @param  array{slug: string, title: string}  $item
     */
    private function indexLine(array $item): string
    {
        $description = $this->docs->meta($item['slug'])['description'];

        return '- ['.$item['title'].']('.url('/docs/'.$item['slug'].'.md').')'.($description ? ': '.$description : '');
    }

    private function fullPage(string $slug): string
    {
        return '<!-- '.url('/docs/'.$slug)." -->\n\n".$this->docs->markdown($slug, absolute: true);
    }

    /**
     * @param  array{framework: string, faq: list<array{question: string, answer: string}>}  $backend
     */
    private function faq(array $backend): string
    {
        $faq = array_map(fn (array $item): string => '### '.$item['question']."\n\n".$item['answer'], $backend['faq']);

        return '# AlfaKit for '.$backend['framework'].": questions and answers\n\n".implode("\n\n", $faq);
    }

    private function landing(string $backend): string
    {
        $data = Backends::get($backend);
        $lines = [
            '# AlfaKit for '.$data['framework'].' (beta)',
            '',
            $data['summary'],
            '',
            'Package: `'.$data['package'].'` '.$data['version'].'. Repository: '.$data['repository'].'. API reference: '.$data['apiReference'].'. Playground (a complete example application): '.$data['repository'].'/tree/main/playground.',
            '',
            $data['agentFacts'],
            '',
            '## Quick start',
            '',
        ];

        foreach ($data['quickStart'] as $index => $step) {
            $lines[] = ($index + 1).'. **'.$step['title'].'.** '.$step['text'];
            $lines[] = '';
            $lines[] = '```'.$step['language'];
            $lines[] = $step['code'];
            $lines[] = '```';
            $lines[] = '';
        }

        $lines[] = '## Documentation';
        $lines[] = '';
        $lines[] = 'Every page as Markdown (all of them in one file: '.url('/llms-'.$backend.'.txt').'):';
        $lines[] = '';

        foreach ($this->backendSection($this->docs->sidebar(), $backend)['items'] ?? [] as $item) {
            $lines[] = $this->indexLine($item);
        }

        $lines[] = '';
        $lines[] = '## Ported';
        $lines[] = '';

        foreach ($data['ported'] as $item) {
            $lines[] = '- '.$item;
        }

        $lines[] = '';
        $lines[] = '## Not ported yet';
        $lines[] = '';

        foreach ($data['notYet'] as $item) {
            $lines[] = '- '.$item;
        }

        $lines[] = '';
        $lines[] = 'Every difference from the PHP package: '.url('/docs/'.$backend.'/parity.md');
        $lines[] = '';
        $lines[] = '## Questions and answers';
        $lines[] = '';

        foreach ($data['faq'] as $item) {
            $lines[] = '### '.$item['question'];
            $lines[] = '';
            $lines[] = $item['answer'];
            $lines[] = '';
        }

        return trim(implode("\n", $lines));
    }

    /**
     * The sidebar section of a server port (`rust`, `go`).
     *
     * @param  array<int, array{label: string, items: array<int, array{slug: string, title: string}>}>  $sections
     * @return array{label: string, items: array<int, array{slug: string, title: string}>}|null
     */
    private function backendSection(array $sections, string $backend): ?array
    {
        foreach ($sections as $section) {
            if ($this->sectionBackend($section) === $backend) {
                return $section;
            }
        }

        return null;
    }

    /**
     * @param  array{label: string, items: array<int, array{slug: string, title: string}>}  $section
     */
    private function sectionBackend(array $section): ?string
    {
        $first = strstr($section['items'][0]['slug'] ?? '', '/', true);

        return $first !== false && Backends::exists($first) ? $first : null;
    }

    private function text(string $content, string $type = 'text/plain'): Response
    {
        return response($content."\n", 200, [
            'Content-Type' => $type.'; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
            'X-Robots-Tag' => 'noindex',
        ]);
    }
}
