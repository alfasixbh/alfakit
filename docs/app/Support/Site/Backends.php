<?php

namespace App\Support\Site;

/**
 * AlfaKit's server ports besides PHP: the landing pages `/rust` and `/go`, their FAQ (shown on
 * the page and sent as FAQPage JSON-LD from the same array), and their lines in llms.txt.
 * Facts here come from the ports' docs pages (content/rust, content/go); keep them in step.
 */
class Backends
{
    /** The release date of both ports' current versions (crate 0.2.1, module v0.2.1), as in the docs' parity pages. */
    public const STATUS_DATE = '2026-12-10';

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
     * @return array{slug: string, name: string, language: string, framework: string, frameworkVersion: string, version: string, package: string, packageLabel: string, repository: string, title: string, description: string, summary: string, quickStart: list<array{title: string, text: string, code: string, language: string}>, ported: list<string>, notYet: list<string>, faq: list<array{question: string, answer: string}>, docs: list<array{label: string, href: string}>}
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
                    'runtimePlatform' => $backend['framework'].' '.$backend['frameworkVersion'],
                    'version' => $backend['version'],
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
     * @return array<string, array{slug: string, name: string, language: string, framework: string, frameworkVersion: string, version: string, package: string, packageLabel: string, repository: string, title: string, description: string, summary: string, quickStart: list<array{title: string, text: string, code: string, language: string}>, ported: list<string>, notYet: list<string>, faq: list<array{question: string, answer: string}>, docs: list<array{label: string, href: string}>}>
     */
    public static function all(): array
    {
        return [
            'rust' => [
                'slug' => 'rust',
                'name' => 'Rust',
                'language' => 'Rust',
                'framework' => 'Laravel Rust',
                'frameworkVersion' => '0.3',
                'version' => '0.2.1',
                'package' => 'alfakit',
                'packageLabel' => 'The alfakit crate',
                'repository' => 'https://github.com/alfasixbh/alfakit-rust',
                'title' => 'AlfaKit for Laravel Rust: a Filament-style admin panel builder (beta)',
                'description' => 'AlfaKit for Laravel Rust (beta): build admin panels, resources, forms, tables and dashboards in Rust and render them with React, Vue or Svelte through Inertia.',
                'summary' => 'AlfaKit for Laravel Rust is the alfakit crate (0.2.1 on crates.io), a beta port of AlfaKit to Laravel Rust 0.3. You define panels, resources, forms, tables, actions and widgets in Rust, and the same @alfakit/react, @alfakit/vue or @alfakit/svelte renderer as the PHP package draws them through Inertia, on SQLite, PostgreSQL, MySQL or MariaDB.',
                'quickStart' => [
                    [
                        'title' => 'Add the crate',
                        'text' => 'Add alfakit 0.2 from crates.io to a Laravel Rust 0.3 application. The database driver is the one your application turns on in laravel-rust.',
                        'language' => 'bash',
                        'code' => "laravel new my-app --rust\ncd my-app\ncargo add alfakit",
                    ],
                    [
                        'title' => 'Register the commands',
                        'text' => 'The service provider adds alfakit:install, alfakit:doctor and the make:alfakit-* generators.',
                        'language' => 'rust',
                        'code' => "// src/app.rs\nApplication::configure()\n    .with_providers(|providers| {\n        providers.add(alfakit::AlfakitServiceProvider);\n    })",
                    ],
                    [
                        'title' => 'Install, generate a resource and build',
                        'text' => 'The installer writes the panel with its sign-in, password reset and profile pages and the renderer\'s entry (React, or Vue or Svelte with --renderer), and wires Vite and the routes. The starter\'s seeder creates test@example.com / password.',
                        'language' => 'bash',
                        'code' => "laravel alfakit:install\nlaravel migrate && laravel db:seed\nlaravel make:alfakit-resource Post --generate\nnpm run build\nlaravel serve   # then open /admin/login",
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
                    '13 language packs with right-to-left layouts; text, dates and validation messages in the request\'s language',
                    'Generators: alfakit:install, make:alfakit-* and alfakit:doctor',
                    'React, Vue and Svelte renderers; SQLite, PostgreSQL, MySQL and MariaDB',
                ],
                'notYet' => [
                    'Multi-tenancy, plugins and clusters',
                    'Multi-factor authentication and email verification',
                    'Import and export, undo, real-time broadcasting',
                ],
                'faq' => [
                    [
                        'question' => 'Is there a Filament for Laravel Rust?',
                        'answer' => 'Yes, in beta: AlfaKit for Laravel Rust (the alfakit crate) brings AlfaKit, a Filament-style admin panel builder, to Laravel Rust 0.3. You define panels, resources, forms, tables, actions and widgets in Rust, and the same @alfakit/react renderer as the PHP package draws them with shadcn components through Inertia.',
                    ],
                    [
                        'question' => 'How do I build an admin panel in Laravel Rust?',
                        'answer' => 'Run cargo add alfakit, register alfakit::AlfakitServiceProvider in src/app.rs, then run laravel alfakit:install, laravel migrate and laravel make:alfakit-resource Post --generate. Build the frontend with npm run build and open /admin/login.',
                    ],
                    [
                        'question' => 'Is AlfaKit for Laravel Rust ready for production?',
                        'answer' => 'Not yet. The crate is a beta: 0.2.1 is on crates.io, and its API can change between 0.x releases. Laravel Rust 0.3 is itself pre-1.0. Read the feature parity page before you rely on a feature.',
                    ],
                    [
                        'question' => 'How does the Rust crate relate to the PHP package?',
                        'answer' => 'The PHP package (alfasix/alfakit) is the reference. The crate ports the server side only and sends the same JSON schema contract to the same internal endpoints; its tests compare that JSON with golden fixtures generated from PHP. Builder methods keep the PHP names in snake_case, such as max_length and record_actions.',
                    ],
                    [
                        'question' => 'Which frontends does AlfaKit for Laravel Rust support?',
                        'answer' => 'React, Vue and Svelte. alfakit:install sets up @alfakit/react by default, or @alfakit/vue or @alfakit/svelte with --renderer=vue or --renderer=svelte. The Laravel Rust starter is React only, so a Vue or Svelte panel sits beside the starter\'s React pages. Every browser test runs against each renderer in CI.',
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
                'frameworkVersion' => '0.3',
                'version' => '0.2.1',
                'package' => 'github.com/alfasixbh/alfakit-go',
                'packageLabel' => 'The alfakit-go module',
                'repository' => 'https://github.com/alfasixbh/alfakit-go',
                'title' => 'AlfaKit for Laravel Go: a Filament-style admin panel builder (beta)',
                'description' => 'AlfaKit for Laravel Go (beta): build admin panels, resources, forms, tables and dashboards in Go and render them with React, Vue or Svelte through Inertia.',
                'summary' => 'AlfaKit for Laravel Go is the github.com/alfasixbh/alfakit-go module (v0.2.1), a beta port of AlfaKit to Laravel Go 0.3. You define panels, resources, forms, tables, actions and widgets in Go, and the same @alfakit/react, @alfakit/vue or @alfakit/svelte renderer as the PHP package draws them through Inertia, on SQLite, PostgreSQL, MySQL or MariaDB.',
                'quickStart' => [
                    [
                        'title' => 'Add the module',
                        'text' => 'Get v0.2.1 in a Laravel Go 0.3 application.',
                        'language' => 'bash',
                        'code' => "laravel new my-app --go\ncd my-app\ngo get github.com/alfasixbh/alfakit-go@v0.2.1",
                    ],
                    [
                        'title' => 'Register the commands',
                        'text' => 'The package adds alfakit:install, alfakit:doctor, make:alfakit-user and the other make:alfakit-* generators.',
                        'language' => 'go',
                        'code' => "// bootstrap/app.go\nimport alfakit \"github.com/alfasixbh/alfakit-go\"\n\nreturn laravel.Options{\n\tPackages: []laravel.Package{alfakit.Package()},\n\t// Web, Migrations, … as before\n}",
                    ],
                    [
                        'title' => 'Install, create a user and a resource',
                        'text' => 'The installer writes the panel with its sign-in page, models/panel_user.go and the renderer\'s entry (React, or Vue or Svelte with --renderer), and wires Vite and the routes.',
                        'language' => 'bash',
                        'code' => "laravel alfakit:install\nlaravel migrate\nlaravel make:alfakit-user\nlaravel make:alfakit-resource Post --generate\nnpm run build\nlaravel serve   # then open /admin/login",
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
                    '13 language packs with right-to-left layouts, translated validation messages and labels',
                    'Generators: alfakit:install, make:alfakit-*, make:alfakit-user and alfakit:doctor',
                    'React, Vue and Svelte renderers; SQLite, PostgreSQL, MySQL and MariaDB',
                ],
                'notYet' => [
                    'Multi-tenancy, multi-factor authentication and plugins',
                    'Import and export, impersonation, real-time updates, PWA',
                    'Table tabs, saved views and the spreadsheet mode',
                ],
                'faq' => [
                    [
                        'question' => 'Is there a Filament for Laravel Go?',
                        'answer' => 'Yes, in beta: AlfaKit for Laravel Go (the github.com/alfasixbh/alfakit-go module) brings AlfaKit, a Filament-style admin panel builder, to Laravel Go 0.3. You define panels, resources, forms, tables, actions and widgets in Go, and the same @alfakit/react renderer as the PHP package draws them with shadcn components through Inertia.',
                    ],
                    [
                        'question' => 'How do I build an admin panel in Laravel Go?',
                        'answer' => 'Run go get github.com/alfasixbh/alfakit-go@v0.2.1, list alfakit.Package() in the Packages of bootstrap/app.go, then run laravel alfakit:install, laravel migrate, laravel make:alfakit-user and laravel make:alfakit-resource Post --generate. Build the frontend with npm run build and open /admin/login.',
                    ],
                    [
                        'question' => 'Is AlfaKit for Laravel Go ready for production?',
                        'answer' => 'Not yet. The module is a beta: v0.2.1 is its current release, and its API can change between v0.x releases. Laravel Go 0.3 is itself pre-1.0. Read the feature parity page before you rely on a feature.',
                    ],
                    [
                        'question' => 'How does the Go module relate to the PHP package?',
                        'answer' => 'The PHP package (alfasix/alfakit) is the reference. The Go module ports the server side only and sends the same JSON schema contract to the same internal endpoints; its tests compare that JSON with golden fixtures generated from PHP. Types keep the PHP class names: TextInput::make(\'title\') becomes alfakit.NewTextInput("title").',
                    ],
                    [
                        'question' => 'Which frontends does AlfaKit for Laravel Go support?',
                        'answer' => 'React, Vue and Svelte. alfakit:install sets up @alfakit/react by default, or @alfakit/vue or @alfakit/svelte with --renderer=vue or --renderer=svelte. Laravel Go\'s starter kit is React only, so a Vue or Svelte panel sits beside the starter\'s React pages. The playground\'s browser walkthroughs run against each renderer in CI.',
                    ],
                    [
                        'question' => 'Does AlfaKit for Laravel Go have generators?',
                        'answer' => 'Yes. alfakit:install sets up the frontend and a panel, make:alfakit-resource --generate writes a resource from a table, make:alfakit-panel, make:alfakit-relation-manager, make:alfakit-page and make:alfakit-widget write the rest, make:alfakit-user creates a user who can sign in, and alfakit:doctor checks the setup. Run them with laravel <command> or ./app <command>.',
                    ],
                    [
                        'question' => 'What is not ported to Laravel Go yet?',
                        'answer' => 'Multi-tenancy, multi-factor authentication, plugins, real-time updates, PWA, impersonation, import and export, table tabs, saved views and the spreadsheet mode are not ported. Records come from a data source instead of Eloquent, and dates are formatted in English in every language.',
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
