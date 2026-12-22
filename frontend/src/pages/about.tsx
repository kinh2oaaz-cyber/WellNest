import { Globe2, HeartPulse, ShieldCheck } from 'lucide-react'
import logo from '../assets/wellnest-logo.png'
import heroImage from '../assets/wellnest-hero.jpg'
import { BotanicalImage } from '../components/common/BotanicalImage'

const PRINCIPLES = [
  {
    icon: HeartPulse,
    title: 'Accessible',
    text: 'Clear language, readable layouts and tools that work for different ages and abilities.',
  },
  {
    icon: ShieldCheck,
    title: 'Trustworthy',
    text: 'Health Library content is attributed to public health sources, and AI guidance is clearly labeled.',
  },
  {
    icon: Globe2,
    title: 'Inclusive',
    text: 'Designed for a global audience, with privacy-conscious handling of personal wellness data.',
  },
]

export const About = () => {
  return (
    <main className="min-h-screen">
      <div className="page-container">
        <header className="page-header">
          <span className="eyebrow">About WellNest</span>
          <h1 className="page-title">Wellness that feels human</h1>
          <p className="body-text max-w-2xl">
            WellNest is a global wellness platform that brings understandable health information,
            self-care tools and supportive guidance into one calm place.
          </p>
        </header>

        <div className="mb-10 grid items-stretch gap-6 md:grid-cols-[1.2fr_1fr]">
          <div className="space-y-4">
            <section className="card card-pad" aria-labelledby="mission-heading">
              <h2 id="mission-heading" className="section-title mb-2">Mission</h2>
              <p className="body-text">
                Make everyday wellness information and self-care tools accessible, understandable
                and useful to everyone.
              </p>
            </section>
            <section className="card card-pad" aria-labelledby="vision-heading">
              <h2 id="vision-heading" className="section-title mb-2">Vision</h2>
              <p className="body-text">
                Build a trustworthy global digital wellness ecosystem where individuals can learn
                about their health, develop healthier habits, understand their wellbeing and access
                reliable educational resources.
              </p>
            </section>
          </div>

          <div className="card flex items-center justify-center bg-soft-mint/50 p-8">
            <BotanicalImage
              src={logo}
              alt="WellNest"
              variant="zoom"
              width={640}
              height={322}
              loading="eager"
              className="w-full max-w-[16rem] bg-transparent"
              imgClassName="w-full"
            />
          </div>
        </div>

        {/* Editorial imagery with a gentle scroll reveal and hover depth */}
        <section className="mb-10" aria-labelledby="about-editorial">
          <h2 id="about-editorial" className="section-title mb-4">
            A calmer way to learn
          </h2>
          <BotanicalImage
            src={heroImage}
            alt="WellNest watercolor brand illustration with green botanical leaves"
            variant="blur"
            reveal
            width={1200}
            height={800}
            className="max-h-72"
            imgClassName="max-h-72"
          />
        </section>

        <section aria-labelledby="principles-heading" className="mb-6">
          <h2 id="principles-heading" className="section-title mb-4">What guides us</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {PRINCIPLES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card card-pad">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-control bg-soft-mint text-primary-green" aria-hidden="true">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mb-1 text-body font-semibold text-primary-text">{title}</h3>
                <p className="text-body-sm text-secondary-text">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="caption max-w-3xl pb-4">
          WellNest provides general wellness education only. It is not a healthcare provider and
          does not diagnose, treat or prescribe. For personal medical concerns, consult a qualified
          professional.
        </p>
      </div>
    </main>
  )
}
