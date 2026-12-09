<?php

namespace App\Support\Site;

/**
 * AlfaKit's server ports besides PHP: the landing pages `/rust` and `/go`, their FAQ (shown on
 * the page and sent as FAQPage JSON-LD from the same array), and their lines in llms.txt.
 * Facts here come from the ports' docs pages (content/rust, content/go); keep them in step.
 */
class Backends
{
    /** The beta status shared by both ports, as of the date in the docs' parity pages. */
    public const STATUS_DATE = '2026-12-09';

    /**
     * @return list<string>
     */
    public static function slugs(): array
    {
        return array_keys(self::all());
    }

    public static function exists(string $slug): bool
    {
        return array_key_exists($slug, self::all());
    }

    /**
     * @return array{slug: string, name: string, language: string, framework: string, package: string, packageLabel: string, repository: string, title: string, description: string, summary: string, quickStart: list<array{title: string, text: string, code: string, language: string}>, ported: list<string>, notYet: list<string>, faq: list<array{question: string, answer: string}>, docs: list<array{label: string, href: string}>}
     */
    public static function get(string $slug): array
    {
        abort_unless(self::exists($slug), 404);

        return self::all()[$slug];
    }

    /**
     * FAQPage and SoftwareSourceCode JSON-LD for a landing page, built from the visible FAQ.
     *
     * @return array<string, mixed>
     */
    public static function jsonLd(string $slug): array
    {
        $backend = self::get($slug);
        $url = url('/'.$slug);

        return [
            '@context' => 'https://schema.org',
            '@graph' => [
                [
                    '@type' => 'SoftwareSourceCode',
                    '@id' => $url.'#software',
                    'name' => 'AlfaKit for '.$backend['framework'],
                    'alternateName' => $backend['package'],
                    'description' => $backend['summary'],
                    'url' => $url,
                    'codeRepository' => $backend['repository'],
                    'programmingLanguage' => ['@type' => 'ComputerLanguage', 'name' => $backend['language']],
                    'runtimePlatform' => $backend['framework'].' 0.2',
                    'license' => 'https://opensource.org/licenses/MIT',
                    'isAccessibleForFree' => true,
                    'creativeWorkStatus' => 'Beta',
                    'isBasedOn' => ['@type' => 'SoftwareApplication', 'name' => 'AlfaKit', 'url' => url('/')],
                    'author' => ['@type' => 'Organization', 'name' => 'Alfa Six', 'url' => Repository::ALFA_SIX],
                ],
                [
                    '@type' => 'FAQPage',
                    '@id' => $url.'#faq',
                    'mainEntity' => array_map(fn (array $item): array => [
                        '@type' => 'Question',
                        'name' => $item['question'],
                        'acceptedAnswer' => ['@type' => 'Answer', 'text' => $item['answer']],
                    ], $backend['faq']),
                ],
            ],
        ];
    }

    /**
     * @return array<string, array{slug: string, name: string, language: string, framework: string, package: string, packageLabel: string, repository: string, title: string, description: string, summary: string, quickStart: list<array{title: string, text: string, code: string, language: string}>, ported: list<string>, notYet: list<string>, faq: list<array{question: string, answer: string}>, docs: list<array{label: string, href: string}>}>
     */
    public static function all(): array
    {
        return [
            'rust' => [
                'slug' => 'rust',
                'name' => 'Rust',
                'language' => 'Rust',
                'framework' => 'Laravel Rust',
                'package' => 'alfakit',
                'packageLabel' => 'The alfakit crate',
                'repository' => 'https://github.com/alfasixbh/alfakit-rust',
                'title' => 'AlfaKit for Laravel Rust: a Filament-style admin panel builder (beta)',
                'description' => 'AlfaKit for Laravel Rust (beta): build admin panels, resources, forms, tables and dashboards in Rust and render them with React through Inertia.',
                'summary' => 'AlfaKit for Laravel Rust is the alfakit crate, a beta port of AlfaKit to Laravel Rust 0.2. You define panels, resources, forms, tables, actions and widgets in Rust, and the same @alfakit/react renderer as the PHP package draws them through Inertia.',
                'quickStart' => [
                    [
                        'title' => 'Add the crate',
                        'text' => 'The crate is not on crates.io yet: add it from Git, next to Laravel Rust 0.2.',
                        'language' => 'toml',
                        'code' => "[dependencies]\nlaravel-rust = { version = \"0.2\", features = [\"database-sqlite\"] }\nalfakit = { git = \"https://github.com/alfasixbh/alfakit-rust\" }",
                    ],
                    [
                        'title' => 'Register the commands',
                        'text' => 'The service provider adds alfakit:install, alfakit:doctor and the make:alfakit-* generators.',
                        'language' => 'rust',
                        'code' => "// src/app.rs\nApplication::configure()\n    .with_providers(|providers| {\n        providers.add(alfakit::AlfakitServiceProvider);\n    })",
                    ],
                    [
                        'title' => 'Install, generate a resource and build',
                        'text' => 'The installer writes the panel, its sign-in page and the React entry, and wires Vite and the routes.',
                        'language' => 'bash',
                        'code' => "laravel alfakit:install\nlaravel migrate\nlaravel make:alfakit-resource Post --generate\nnpm run build\nlaravel serve   # then open /admin/login",
                    ],
                ],
                'ported' => [
                    'Resources with list, create, edit, view and delete pages',
                    'Forms: 25 field types, live fields, repeaters, builders, uploads and rich editors',
                    'Tables: 8 column types, filters, search, sorting, grouping, summaries, bulk actions',
                    'Actions, modals, prebuilt actions, toasts and database notifications',
                    'Layout components, infolists and the view page',
                    'Widgets, dashboards, relation managers and nested resources',
                    'Themes, navigation, global search, sign-in, registration, password reset, profile',
                    '13 language packs with right-to-left layouts',
                    'Generators: alfakit:install, make:alfakit-* and alfakit:doctor',
                ],
                'notYet' => [
                    'Multi-tenancy, plugins and clusters',
                    'Multi-factor authentication and email verification',
                    'Import and export, undo, real-time broadcasting',
                ],
                'faq' => [
                    [
                        'question' => 'Is there a Filament for Laravel Rust?',
                        'answer' => 'Yes, in beta: AlfaKit for Laravel Rust (the alfakit crate) brings AlfaKit, a Filament-style admin panel builder, to Laravel Rust 0.2. You define panels, resources, forms, tables, actions and widgets in Rust, and the same @alfakit/react renderer as the PHP package draws them with shadcn components through Inertia.',
                    ],
                    [
                        'question' => 'How do I build an admin panel in Laravel Rust?',
                        'answer' => 'Add the alfakit crate from Git, register alfakit::AlfakitServiceProvider in src/app.rs, then run laravel alfakit:install, laravel migrate and laravel make:alfakit-resource Post --generate. Build the frontend with npm run build and open /admin/login.',
                    ],
                    [
                        'question' => 'Is AlfaKit for Laravel Rust ready for production?',
                        'answer' => 'Not yet. Laravel Rust 0.2 is itself a beta, and the crate is a pre-release (0.1.0) that is not on crates.io yet. APIs can change, so pin a Git commit and read the feature parity page before you rely on a feature.',
                    ],
                    [
                        'question' => 'How does the Rust crate relate to the PHP package?',
                        'answer' => 'The PHP package (alfasix/alfakit) is the reference. The crate ports the server side only and sends the same JSON schema contract to the same internal endpoints; its tests compare that JSON with golden fixtures generated from PHP. Builder methods keep the PHP names in snake_case, such as max_length and record_actions.',
                    ],
                    [
                        'question' => 'Which frontends does AlfaKit for Laravel Rust support?',
                        'answer' => 'The installer sets up React with @alfakit/react. The Vue and Svelte renderers read the same JSON but have not been tested with the crate.',
                    ],
                    [
                        'question' => 'What is not ported to Laravel Rust yet?',
                        'answer' => 'Multi-tenancy, plugins, clusters, multi-factor authentication, email verification, import and export, undo and real-time broadcasting are not ported. Records come from a data source instead of Eloquent, and authorisation is Resource::can() instead of policies.',
                    ],
                ],
                'docs' => [
                    ['label' => 'Introduction', 'href' => '/docs/rust/introduction'],
                    ['label' => 'Installation', 'href' => '/docs/rust/installation'],
                    ['label' => 'Resources', 'href' => '/docs/rust/resources'],
                    ['label' => 'Forms', 'href' => '/docs/rust/forms'],
                    ['label' => 'Tables', 'href' => '/docs/rust/tables'],
                    ['label' => 'Generators', 'href' => '/docs/rust/generators'],
                    ['label' => 'Feature parity', 'href' => '/docs/rust/parity'],
                ],
            ],
            'go' => [
                'slug' => 'go',
                'name' => 'Go',
                'language' => 'Go',
                'framework' => 'Laravel Go',
                'package' => 'github.com/alfasixbh/alfakit-go',
                'packageLabel' => 'The alfakit-go module',
                'repository' => 'https://github.com/alfasixbh/alfakit-go',
                'title' => 'AlfaKit for Laravel Go: a Filament-style admin panel builder (beta)',
                'description' => 'AlfaKit for Laravel Go (beta): build admin panels, resources, forms, tables and dashboards in Go and render them with React through Inertia.',
                'summary' => 'AlfaKit for Laravel Go is the github.com/alfasixbh/alfakit-go module, a beta port of AlfaKit to Laravel Go 0.2. You define panels, resources, forms, tables, actions and widgets in Go, and the same @alfakit/react renderer as the PHP package draws them through Inertia.',
                'quickStart' => [
                    [
                        'title' => 'Add the module',
                        'text' => 'The module has no tags yet and is not on the Go module proxy: take main, or use a replace directive to a local checkout.',
                        'language' => 'bash',
                        'code' => "laravel new example-app --go\ncd example-app\ngo get github.com/alfasixbh/alfakit-go@main",
                    ],
                    [
                        'title' => 'Declare a panel and its routes',
                        'text' => 'A panel is typed by your user model, whose pointer implements alfakit.HasPanelUser.',
                        'language' => 'go',
                        'code' => "var Panel = alfakit.NewPanel[models.User](\"admin\").\n\tBrand(\"Acme\").\n\tLogin().\n\tResource(Posts{})\n\n// routes/web.go\nadmin.Panel.Routes(route)",
                    ],
                    [
                        'title' => 'Install the renderer and run',
                        'text' => 'Start the frontend with createAlfakit from @alfakit/react, then build and serve.',
                        'language' => 'bash',
                        'code' => "npm install @alfakit/react tw-animate-css\nlaravel migrate\nnpm run build\ngo build -o app . && ./app serve   # then open /admin",
                    ],
                ],
                'ported' => [
                    'Resources with list, create, edit and view pages',
                    'Forms: 26 of the 27 field types, live fields, repeaters, builders, uploads and rich editors',
                    'Tables: 8 column types, filters, editable cells, groups, summaries, bulk actions',
                    'Actions, modals, prebuilt actions, toasts and the database notifications bell',
                    'Layout components, all 8 infolist entry types and the view page',
                    'Widgets, one dashboard, relation managers and nested resources',
                    'Themes, navigation, global search, sign-in, registration, password reset, email verification, profile',
                    '13 language packs with right-to-left layouts',
                ],
                'notYet' => [
                    'Install and make generators: setup is manual',
                    'Multi-tenancy, multi-factor authentication and plugins',
                    'Import and export, impersonation, real-time updates, PWA',
                ],
                'faq' => [
                    [
                        'question' => 'Is there a Filament for Laravel Go?',
                        'answer' => 'Yes, in beta: AlfaKit for Laravel Go (the github.com/alfasixbh/alfakit-go module) brings AlfaKit, a Filament-style admin panel builder, to Laravel Go 0.2. You define panels, resources, forms, tables, actions and widgets in Go, and the same @alfakit/react renderer as the PHP package draws them with shadcn components through Inertia.',
                    ],
                    [
                        'question' => 'How do I build an admin panel in Laravel Go?',
                        'answer' => 'Add the github.com/alfasixbh/alfakit-go module, make your user model implement alfakit.HasPanelUser, declare a panel with alfakit.NewPanel[models.User]("admin"), add a resource and call Panel.Routes(route) in routes/web.go. Install @alfakit/react, start it with createAlfakit, run npm run build and open /admin.',
                    ],
                    [
                        'question' => 'Is AlfaKit for Laravel Go ready for production?',
                        'answer' => 'Not yet. Laravel Go 0.2 is itself a beta, and the module is a pre-release with no tags that is not on the Go module proxy yet. APIs can change, so pin a commit and read the feature parity page before you rely on a feature.',
                    ],
                    [
                        'question' => 'How does the Go module relate to the PHP package?',
                        'answer' => 'The PHP package (alfasix/alfakit) is the reference. The Go module ports the server side only and sends the same JSON schema contract to the same internal endpoints; its tests compare that JSON with golden fixtures generated from PHP. Types keep the PHP class names: TextInput::make(\'title\') becomes alfakit.NewTextInput("title").',
                    ],
                    [
                        'question' => 'Which frontends does AlfaKit for Laravel Go support?',
                        'answer' => 'React, with @alfakit/react started by createAlfakit. The Vue and Svelte renderers read the same JSON but have not been tested with the Go module.',
                    ],
                    [
                        'question' => 'Does AlfaKit for Laravel Go have generators?',
                        'answer' => 'Not yet. There is no install or make command in the Go port; the docs give copy-paste skeletons for a panel and a resource, taken from the module\'s playground application.',
                    ],
                    [
                        'question' => 'What is not ported to Laravel Go yet?',
                        'answer' => 'Multi-tenancy, multi-factor authentication, plugins, real-time updates, PWA, impersonation, import and export, saved views and the spreadsheet mode are not ported. Records come from a data source instead of Eloquent, and dates are formatted in English in every language.',
                    ],
                ],
                'docs' => [
                    ['label' => 'Introduction', 'href' => '/docs/go/introduction'],
                    ['label' => 'Installation', 'href' => '/docs/go/installation'],
                    ['label' => 'Resources', 'href' => '/docs/go/resources'],
                    ['label' => 'Forms', 'href' => '/docs/go/forms'],
                    ['label' => 'Tables', 'href' => '/docs/go/tables'],
                    ['label' => 'Generators', 'href' => '/docs/go/generators'],
                    ['label' => 'Feature parity', 'href' => '/docs/go/parity'],
                ],
            ],
        ];
    }
}
