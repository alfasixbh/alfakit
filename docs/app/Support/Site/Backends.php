<?php

namespace App\Support\Site;

use App\Support\Documentation;

/**
 * AlfaKit's server ports besides PHP: the landing pages `/rust` and `/go`, their FAQ (shown on
 * the page and sent as FAQPage JSON-LD from the same array), and their lines in llms.txt.
 * Facts here come from the ports' docs pages (content/rust, content/go); keep them in step.
 */
class Backends
{
    /** The release date of both ports' current versions (crate 0.2.4, module v0.2.4), as in the docs' parity pages. */
    public const STATUS_DATE = '2026-12-15';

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
     * @return array{slug: string, name: string, language: string, framework: string, frameworkVersion: string, version: string, package: string, packageLabel: string, repository: string, apiReference: string, title: string, description: string, summary: string, agentFacts: string, quickStart: list<array{title: string, text: string, code: string, language: string}>, ported: list<string>, notYet: list<string>, faq: list<array{question: string, answer: string}>, docs: list<array{label: string, href: string}>, demo: string}
     */
    public static function get(string $slug): array
    {
        abort_unless(self::exists($slug), 404);

        return self::all()[$slug] + ['docs' => self::docs($slug), 'demo' => self::demoUrl($slug)];
    }

    /**
     * The port's live demo (its playground), from config docs.demo_{slug}_url.
     */
    public static function demoUrl(string $slug): string
    {
        $url = config('docs.demo_'.$slug.'_url');

        return is_string($url) ? $url : '';
    }

    /**
     * Every docs page of a port, in sidebar order (the section whose pages live under `{slug}/`).
     *
     * @return list<array{label: string, href: string}>
     */
    public static function docs(string $slug): array
    {
        $docs = [];

        foreach (app(Documentation::class)->sidebar() as $section) {
            foreach ($section['items'] as $item) {
                if (str_starts_with($item['slug'], $slug.'/')) {
                    $docs[] = ['label' => $item['title'], 'href' => '/docs/'.$item['slug']];
                }
            }
        }

        return $docs;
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
     * @return array<string, array{slug: string, name: string, language: string, framework: string, frameworkVersion: string, version: string, package: string, packageLabel: string, repository: string, apiReference: string, title: string, description: string, summary: string, agentFacts: string, quickStart: list<array{title: string, text: string, code: string, language: string}>, ported: list<string>, notYet: list<string>, faq: list<array{question: string, answer: string}>}>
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
                'version' => '0.2.4',
                'package' => 'alfakit',
                'packageLabel' => 'The alfakit crate',
                'repository' => 'https://github.com/alfasixbh/alfakit-rust',
                'apiReference' => 'https://docs.rs/alfakit',
                'title' => 'AlfaKit for Laravel Rust: a Filament-style admin panel builder (beta)',
                'description' => 'AlfaKit for Laravel Rust (beta): build admin panels, resources, forms, tables and dashboards in Rust and render them with React, Vue or Svelte through Inertia.',
                'summary' => 'AlfaKit for Laravel Rust is the alfakit crate (0.2.4 on crates.io), a beta port of AlfaKit to Laravel Rust 0.3. You define panels, resources, forms, tables, actions and widgets in Rust, and the same @alfakit/react, @alfakit/vue or @alfakit/svelte renderer as the PHP package draws them through Inertia, on SQLite, PostgreSQL, MySQL or MariaDB.',
                'agentFacts' => 'Key facts for agents (Laravel Rust): the crate is `alfakit` 0.2.4 on crates.io, for Laravel Rust 0.3; import it with `use alfakit::prelude::*;`. You need the Laravel CLI (`laravel --version` prints "Laravel CLI …"; install it with `curl -fsSL https://laravel.com/install.sh | sh`, not the PHP Laravel Installer from Composer or Herd), plus `cargo` and `npm` on the PATH. Steps: `laravel new my-app --rust`, `cargo add alfakit`, add `providers.add(alfakit::AlfakitServiceProvider)` in `src/app.rs`, `laravel alfakit:install` (`--renderer=react|vue|svelte`), `laravel migrate`, create your tables with `laravel make:migration`, then `laravel make:alfakit-resource Post --generate`. Code lives in `src/<panel>/` (`src/admin/mod.rs`), not `app/Alfakit`; there is no `php artisan`. Builders keep many PHP method names in snake_case (`max_length`, `record_actions`), but not every PHP method or argument is ported and some signatures differ: check a method on the Laravel Rust pages or on https://docs.rs/alfakit before you use it from a PHP page. Records come from a data source (`TableSource`), not Eloquent; authorisation is `Resource::can()`, not policies. A complete example application: https://github.com/alfasixbh/alfakit-rust/tree/main/playground.',
                'quickStart' => [
                    [
                        'title' => 'Get the Laravel CLI',
                        'text' => 'laravel new --rust needs the Laravel CLI ("Laravel CLI …"), not the PHP Laravel Installer that Composer and Herd install. You also need cargo and npm on your PATH.',
                        'language' => 'bash',
                        'code' => "curl -fsSL https://laravel.com/install.sh | sh\nlaravel --version   # Laravel CLI …\ncargo --version",
                    ],
                    [
                        'title' => 'Create the app and add the crate',
                        'text' => 'The starter uses PostgreSQL. For SQLite, switch the laravel-rust feature in Cargo.toml from database-postgres to database-sqlite and set DB_CONNECTION=sqlite and DATABASE_URL=sqlite://database/database.sqlite?mode=rwc in .env.',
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
                        'title' => 'Install and migrate',
                        'text' => 'The installer writes the panel with its sign-in, password reset and profile pages and the renderer\'s entry (React, or Vue or Svelte with --renderer), and wires Vite and the routes. The starter\'s seeder creates test@example.com / password.',
                        'language' => 'bash',
                        'code' => "laravel alfakit:install\nlaravel migrate && laravel db:seed\nlaravel make:migration create_posts_table",
                    ],
                    [
                        'title' => 'Describe the posts table',
                        'text' => 'make:migration writes database/migrations/<time>_create_posts_table.rs; give it the columns, then run laravel migrate. --generate reads them in the next step.',
                        'language' => 'rust',
                        'code' => "use laravel::db::Transaction;\n\npub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {\n    tx.schema()\n        .create(\"posts\", |table| {\n            table.id();\n            table.foreign_id(\"user_id\").constrained();\n            table.string(\"title\");\n            table.text(\"body\").nullable();\n            table.boolean(\"is_published\").default(false);\n            table.timestamps();\n            table.soft_deletes();\n        })\n        .await\n}",
                    ],
                    [
                        'title' => 'Generate a resource, build and serve',
                        'text' => 'Pick the host and port with --host and --port, and keep APP_URL in .env on the same address. Then open /admin/login.',
                        'language' => 'bash',
                        'code' => "laravel migrate\nlaravel make:alfakit-resource Post --generate\nnpm run build\nlaravel serve --host 127.0.0.1 --port 8000",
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
                        'answer' => 'With the Laravel CLI (laravel --version prints "Laravel CLI", not the PHP Laravel Installer), run laravel new my-app --rust and cargo add alfakit, register alfakit::AlfakitServiceProvider in src/app.rs, then run laravel alfakit:install and laravel migrate, create the posts table with laravel make:migration create_posts_table, and run laravel make:alfakit-resource Post --generate. Build the frontend with npm run build and open /admin/login.',
                    ],
                    [
                        'question' => 'Is AlfaKit for Laravel Rust ready for production?',
                        'answer' => 'Not yet. The crate is a beta: 0.2.4 is on crates.io, and its API can change between 0.x releases. Laravel Rust 0.3 is itself pre-1.0. Read the feature parity page before you rely on a feature.',
                    ],
                    [
                        'question' => 'How does the Rust crate relate to the PHP package?',
                        'answer' => 'The PHP package (alfasix/alfakit) is the reference. The crate ports the server side only and sends the same JSON schema contract to the same internal endpoints; its tests compare that JSON with golden fixtures generated from PHP. Builder methods keep the PHP names in snake_case, such as max_length and record_actions, but not every PHP method is ported and some signatures differ: check the Laravel Rust pages or docs.rs before you use a method from the PHP docs.',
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
            ],
            'go' => [
                'slug' => 'go',
                'name' => 'Go',
                'language' => 'Go',
                'framework' => 'Laravel Go',
                'frameworkVersion' => '0.3',
                'version' => '0.2.4',
                'package' => 'github.com/alfasixbh/alfakit-go',
                'packageLabel' => 'The alfakit-go module',
                'repository' => 'https://github.com/alfasixbh/alfakit-go',
                'apiReference' => 'https://pkg.go.dev/github.com/alfasixbh/alfakit-go',
                'title' => 'AlfaKit for Laravel Go: a Filament-style admin panel builder (beta)',
                'description' => 'AlfaKit for Laravel Go (beta): build admin panels, resources, forms, tables and dashboards in Go and render them with React, Vue or Svelte through Inertia.',
                'summary' => 'AlfaKit for Laravel Go is the github.com/alfasixbh/alfakit-go module (v0.2.4), a beta port of AlfaKit to Laravel Go 0.3. You define panels, resources, forms, tables, actions and widgets in Go, and the same @alfakit/react, @alfakit/vue or @alfakit/svelte renderer as the PHP package draws them through Inertia, on SQLite, PostgreSQL, MySQL or MariaDB.',
                'agentFacts' => 'Key facts for agents (Laravel Go): the module is `github.com/alfasixbh/alfakit-go` v0.2.4, for Laravel Go 0.3; import it as `alfakit "github.com/alfasixbh/alfakit-go"`. You need the Laravel CLI (`laravel --version` prints "Laravel CLI …"; install it with `curl -fsSL https://laravel.com/install.sh | sh`, not the PHP Laravel Installer from Composer or Herd), plus `go` (1.27 or newer) and `npm` on the PATH. Steps: `laravel new my-app --go`, `go get github.com/alfasixbh/alfakit-go@v0.2.4`, list `alfakit.Package()` in the `Packages` of `bootstrap/app.go`, `laravel alfakit:install` (`--renderer=react|vue|svelte`), `laravel migrate`, `laravel make:alfakit-user`, create your tables with `laravel make:migration`, then `laravel make:alfakit-resource Post --generate`. The application\'s Go module is named `app` (`app/models`); panels live in their own package (`admin/admin.go`), not `app/Alfakit`; there is no `php artisan`. Constructors are `alfakit.New<Class>` and methods keep the PHP names in Go case, but not every PHP method or argument is ported and some signatures differ: check a method on the Laravel Go pages or on https://pkg.go.dev/github.com/alfasixbh/alfakit-go before you use it from a PHP page. Records come from a data source (`alfakit.NewTableSource`), not Eloquent; authorisation is the resource\'s `Can`, not policies. A complete example application: https://github.com/alfasixbh/alfakit-go/tree/main/playground.',
                'quickStart' => [
                    [
                        'title' => 'Get the Laravel CLI',
                        'text' => 'laravel new --go needs the Laravel CLI ("Laravel CLI …"), not the PHP Laravel Installer that Composer and Herd install. You also need Go 1.27 or newer and npm on your PATH.',
                        'language' => 'bash',
                        'code' => "curl -fsSL https://laravel.com/install.sh | sh\nlaravel --version   # Laravel CLI …\ngo version",
                    ],
                    [
                        'title' => 'Create the app and add the module',
                        'text' => 'The starter uses PostgreSQL. For SQLite, use sqlite.Driver (go.laravel.com/db/sqlite) instead of postgres.Driver in bootstrap/app.go, set DATABASE_URL=sqlite:storage/database.sqlite in .env and run go mod tidy.',
                        'language' => 'bash',
                        'code' => "laravel new my-app --go\ncd my-app\ngo get github.com/alfasixbh/alfakit-go@v0.2.4",
                    ],
                    [
                        'title' => 'Register the commands',
                        'text' => 'The package adds alfakit:install, alfakit:doctor, make:alfakit-user and the other make:alfakit-* generators.',
                        'language' => 'go',
                        'code' => "// bootstrap/app.go\nimport alfakit \"github.com/alfasixbh/alfakit-go\"\n\nreturn laravel.Options{\n\tPackages: []laravel.Package{alfakit.Package()},\n\t// Web, Migrations, … as before\n}",
                    ],
                    [
                        'title' => 'Install, migrate and create a user',
                        'text' => 'The installer writes the panel with its sign-in page, models/panel_user.go and the renderer\'s entry (React, or Vue or Svelte with --renderer), and wires Vite and the routes.',
                        'language' => 'bash',
                        'code' => "laravel alfakit:install\nlaravel migrate\nlaravel make:alfakit-user\nlaravel make:migration create_posts_table",
                    ],
                    [
                        'title' => 'Describe the posts table',
                        'text' => 'make:migration writes database/migrations/<time>_create_posts_table.go and registers it in migrations.go; give it the columns, then run laravel migrate. --generate reads them in the next step.',
                        'language' => 'go',
                        'code' => "package migrations\n\nimport (\n\t\"context\"\n\n\t\"go.laravel.com/schema\"\n)\n\nfunc createPostsTable(ctx context.Context) error {\n\treturn schema.Create(ctx, \"posts\", func(table *schema.Blueprint) {\n\t\ttable.ID()\n\t\ttable.ForeignID(\"user_id\").Constrained()\n\t\ttable.String(\"title\")\n\t\ttable.Text(\"body\").Nullable()\n\t\ttable.Boolean(\"is_published\").Default(false)\n\t\ttable.Timestamps()\n\t\ttable.SoftDeletes()\n\t})\n}",
                    ],
                    [
                        'title' => 'Generate a resource, build and serve',
                        'text' => 'Pick the host and port with --host and --port, and keep APP_URL in .env on the same address. Then open /admin/login and sign in with the user you created.',
                        'language' => 'bash',
                        'code' => "laravel migrate\nlaravel make:alfakit-resource Post --generate\nnpm run build\nlaravel serve --host 127.0.0.1 --port 8000",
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
                        'answer' => 'With the Laravel CLI (laravel --version prints "Laravel CLI", not the PHP Laravel Installer), run laravel new my-app --go and go get github.com/alfasixbh/alfakit-go@v0.2.4, list alfakit.Package() in the Packages of bootstrap/app.go, then run laravel alfakit:install, laravel migrate and laravel make:alfakit-user, create the posts table with laravel make:migration create_posts_table, and run laravel make:alfakit-resource Post --generate. Build the frontend with npm run build and open /admin/login.',
                    ],
                    [
                        'question' => 'Is AlfaKit for Laravel Go ready for production?',
                        'answer' => 'Not yet. The module is a beta: v0.2.4 is its current release, and its API can change between v0.x releases. Laravel Go 0.3 is itself pre-1.0. Read the feature parity page before you rely on a feature.',
                    ],
                    [
                        'question' => 'How does the Go module relate to the PHP package?',
                        'answer' => 'The PHP package (alfasix/alfakit) is the reference. The Go module ports the server side only and sends the same JSON schema contract to the same internal endpoints; its tests compare that JSON with golden fixtures generated from PHP. Types keep the PHP class names: TextInput::make(\'title\') becomes alfakit.NewTextInput("title"), but not every PHP method is ported and some signatures differ: check the Laravel Go pages or pkg.go.dev before you use a method from the PHP docs.',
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
            ],
        ];
    }
}
