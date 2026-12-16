import { SiteLayout } from '@/components/site/site-layout'
import { CodeWindow, PageHero, SectionHeading } from '@/components/site/ui'
import { Button } from '@alfakit/react'
import { Link } from '@inertiajs/react'
import { ArrowRight, Check, CircleDashed } from 'lucide-react'

/** App\Support\Site\Backends: AlfaKit for Laravel Rust or Laravel Go. */
interface Backend {
    slug: string
    name: string
    framework: string
    package: string
    packageLabel: string
    repository: string
    summary: string
    quickStart: Array<{ title: string; text: string; code: string; language: string }>
    ported: string[]
    notYet: string[]
    faq: Array<{ question: string; answer: string }>
    docs: Array<{ label: string; href: string }>
    demo: string
}

const FILE_TITLES: Record<string, string> = {
    toml: 'Cargo.toml',
    rust: 'Rust',
    go: 'Go',
    bash: 'Terminal',
}

export default function BackendPage({
    backend,
    other,
}: {
    backend: Backend
    other: Array<{ slug: string; framework: string }>
}) {
    return (
        <SiteLayout>
            <PageHero
                eyebrow={`${backend.framework} · Beta`}
                title={`AlfaKit for ${backend.framework}`}
            >
                <p>{backend.summary}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                    <Button asChild size="lg">
                        <Link href={`/docs/${backend.slug}/installation`}>
                            Install <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
                        </Link>
                    </Button>
                    <Button asChild size="lg" variant="outline" className="bg-background">
                        <a href={backend.demo}>Live demo</a>
                    </Button>
                    <Button asChild size="lg" variant="outline" className="bg-background">
                        <Link href={`/docs/${backend.slug}/parity`}>Feature parity</Link>
                    </Button>
                </div>
                <p className="mt-4 text-sm">
                    {backend.packageLabel}: <code dir="ltr">{backend.package}</code> · MIT ·
                    Pre-release
                </p>
            </PageHero>

            <section aria-labelledby="quick-start" className="mx-auto max-w-screen-xl px-4 py-14">
                <SectionHeading
                    id="quick-start"
                    eyebrow="Quick start"
                    title={`A panel in ${backend.quickStart.length} steps`}
                >
                    The {backend.framework} server builds the same JSON as the PHP package, so the
                    published <code dir="ltr">@alfakit/react</code>,{' '}
                    <code dir="ltr">@alfakit/vue</code> or <code dir="ltr">@alfakit/svelte</code>{' '}
                    renderer draws it unchanged.
                </SectionHeading>
                <ol className="mt-10 grid gap-6 lg:grid-cols-3">
                    {backend.quickStart.map((step, index) => (
                        <li key={step.title} className="flex min-w-0 flex-col gap-3">
                            <h3 className="flex items-center gap-2 text-lg font-semibold">
                                <span
                                    className="bg-brand-navy flex size-7 shrink-0 items-center justify-center rounded-full text-sm text-white"
                                    aria-hidden="true"
                                >
                                    {index + 1}
                                </span>
                                {step.title}
                            </h3>
                            <p className="text-muted-foreground text-sm">{step.text}</p>
                            <CodeWindow
                                title={FILE_TITLES[step.language] ?? step.language}
                                code={step.code}
                                language={step.language}
                                className="mt-auto"
                            />
                        </li>
                    ))}
                </ol>
            </section>

            <section aria-labelledby="status" className="bg-muted/40 border-y">
                <div className="mx-auto grid max-w-screen-xl gap-10 px-4 py-14 lg:grid-cols-2">
                    <div>
                        <h2 id="status" className="text-2xl font-bold tracking-tight">
                            Ported to {backend.framework}
                        </h2>
                        <ul className="mt-5 flex flex-col gap-2 text-sm">
                            {backend.ported.map((item) => (
                                <li key={item} className="flex items-start gap-2">
                                    <Check
                                        className="text-primary mt-0.5 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Not ported yet</h2>
                        <ul className="mt-5 flex flex-col gap-2 text-sm">
                            {backend.notYet.map((item) => (
                                <li key={item} className="flex items-start gap-2">
                                    <CircleDashed
                                        className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    {item}
                                </li>
                            ))}
                        </ul>
                        <Link
                            href={`/docs/${backend.slug}/parity`}
                            className="text-primary mt-5 inline-flex items-center gap-1.5 text-sm font-semibold"
                        >
                            Every difference from the PHP package{' '}
                            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>

            <section aria-labelledby="faq" className="mx-auto max-w-screen-xl px-4 py-14">
                <SectionHeading
                    id="faq"
                    eyebrow="FAQ"
                    title={`Questions about AlfaKit for ${backend.framework}`}
                />
                <dl className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
                    {backend.faq.map((item) => (
                        <div key={item.question}>
                            <dt className="text-lg font-semibold">{item.question}</dt>
                            <dd className="text-muted-foreground mt-2 text-sm leading-6">
                                {item.answer}
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section aria-labelledby="read-more" className="mx-auto max-w-screen-xl px-4 pb-16">
                <div className="bg-brand-cream dark:bg-card flex flex-col gap-6 rounded-xl border p-6 lg:flex-row lg:items-start">
                    <div className="flex-1">
                        <h2 id="read-more" className="text-lg font-bold">
                            Read the {backend.framework} docs
                        </h2>
                        <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                            {backend.docs.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
                                    >
                                        <ArrowRight
                                            className="text-brand-orange size-3.5 shrink-0 rtl:rotate-180"
                                            aria-hidden="true"
                                        />
                                        {item.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline" className="bg-background">
                            <Link href="/docs">PHP docs</Link>
                        </Button>
                        {other.map((item) => (
                            <Button
                                key={item.slug}
                                asChild
                                variant="outline"
                                className="bg-background"
                            >
                                <Link href={`/${item.slug}`}>AlfaKit for {item.framework}</Link>
                            </Button>
                        ))}
                        <Button asChild variant="outline" className="bg-background">
                            <a href={backend.repository}>Repository</a>
                        </Button>
                    </div>
                </div>
            </section>
        </SiteLayout>
    )
}
