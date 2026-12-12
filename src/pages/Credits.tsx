import { Bot, Library, Palette, Users } from 'lucide-react'
import { Alert, Card, SectionHeader } from '../components/ui'
import { AI_TOOLS, ASSETS, LIBRARIES, TEAM } from '../data/credits'

export function CreditsPage() {
  return (
    <div className="animate-fade-up space-y-5">
      <div>
        <p className="eyebrow">Who and what made this</p>
        <h1 className="display-title mt-1 text-3xl md:text-4xl">Credits</h1>
        <p className="mt-2 max-w-2xl text-sm muted">
          StudyPilot AI was made for the GlenTech Summit I AI Hackathon. This page lists the people, AI tools,
          libraries and assets behind it, so it is clear what we built and what we used.
        </p>
      </div>

      {TEAM.length ? (
        <Card className="card-pad">
          <SectionHeader title="Team" description="What each team member contributed" icon={<Users size={16} />} />
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {TEAM.map((member) => (
              <li key={member.name} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <p className="text-sm font-semibold">{member.name}</p>
                <p className="mt-0.5 text-xs faint">{member.contribution}</p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="card-pad">
        <SectionHeader title="AI tools used to build the app" description="Honest disclosure of AI coding help" icon={<Bot size={16} />} />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {AI_TOOLS.map((tool) => (
            <div key={tool.tool} className="rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
              <p className="text-sm font-semibold">{tool.tool} <span className="badge ml-1">{tool.model}</span></p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs muted">
                {tool.usedFor.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <Alert className="mt-4" title="Inside the app">
          The study assistant uses an offline rule-and-evidence engine by default. Live AI only runs when a server model
          is configured, and every reply says which one answered. AI can make mistakes, so check important content.
        </Alert>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card className="card-pad">
          <SectionHeader title="Open-source libraries" description="Installed through npm. No library code was copied into our source." icon={<Library size={16} />} />
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="faint">
                  <th className="py-2 pr-3 font-semibold">Library</th>
                  <th className="py-2 pr-3 font-semibold">Licence</th>
                  <th className="py-2 font-semibold">Used for</th>
                </tr>
              </thead>
              <tbody>
                {LIBRARIES.map((lib) => (
                  <tr key={lib.name} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="py-2 pr-3 font-medium">{lib.name}</td>
                    <td className="py-2 pr-3 faint">{lib.licence}</td>
                    <td className="py-2 muted">{lib.usedFor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeader title="Assets & content" icon={<Palette size={16} />} />
          <dl className="mt-4 space-y-3">
            {ASSETS.map((asset) => (
              <div key={asset.title}>
                <dt className="text-xs font-semibold">{asset.title}</dt>
                <dd className="mt-0.5 text-xs faint leading-relaxed">{asset.detail}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  )
}
