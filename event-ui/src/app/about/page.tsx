import { PublicLayout } from "@/components/layout/PublicLayout";
import { CheckCircle, Users, CalendarDays, Heart, Mail, Phone, MapPin, Building2, Hash, Globe, Flag, Calendar } from "lucide-react";
import org from "@/config/organization.json";

export default function AboutPage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="border-y bg-surface-low py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8 text-center">
          <h1 className="mb-4 font-display text-display-sm text-foreground text-balance lg:text-headline-lg">
            About Sri Lankan Association in Tampere
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Connecting the Sri Lankan community in Tampere through culture,
            friendship, and memorable events.
          </p>
        </div>
      </section>

      {/* Main content */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="mb-4 font-display text-headline-sm text-foreground lg:text-headline-lg">Who We Are</h2>
              <p className="text-muted-foreground mb-4">
                We are a community organisation based in Tampere, Finland, dedicated
                to bringing together Sri Lankans and friends of Sri Lanka living in
                and around Tampere. Our events celebrate Sri Lankan culture, build
                lasting friendships, and create a home away from home.
              </p>
              <p className="text-muted-foreground mb-6">
                From cultural festivals and traditional celebrations to sports days
                and community gatherings, we organise events for all ages throughout
                the year.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <span>Curated selection of cultural and community events</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <span>Easy online registration and digital ticket management</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <span>Open to the whole community — everyone is welcome</span>
                </li>
              </ul>
            </div>
            <div className="relative aspect-square overflow-hidden rounded-md border bg-card p-2">
              <img
                src="/images/about-page.jpg"
                alt="Sri Lankan families sharing food and laughter at an outdoor table by the Tammerkoski rapids, with the Finlayson chimney and Näsinneula tower behind"
                className="h-full w-full rounded object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats / highlights */}
      <section className="border-y bg-surface-low py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-md bg-secondary p-4">
                <CalendarDays className="h-7 w-7 text-primary" />
              </div>
              <h3 className="font-display text-xl font-semibold">Regular Events</h3>
              <p className="text-muted-foreground text-sm">
                Throughout the year we host cultural celebrations, sports days,
                and social gatherings for the whole family.
              </p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-md bg-secondary p-4">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <h3 className="font-display text-xl font-semibold">Growing Community</h3>
              <p className="text-muted-foreground text-sm">
                Members from all backgrounds are welcome. Join a warm and
                welcoming community right here in Tampere.
              </p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-md bg-secondary p-4">
                <Heart className="h-7 w-7 text-primary" />
              </div>
              <h3 className="font-display text-xl font-semibold">Volunteer-Run</h3>
              <p className="text-muted-foreground text-sm">
                Every event is organised by passionate volunteers who care about
                keeping our culture alive abroad.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Organisation Details */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="mb-2 font-display text-headline-sm text-foreground lg:text-headline-lg">Organisation Details</h2>
            <p className="text-muted-foreground">Official information about our registered association</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Official info card */}
            <div className="rounded-md border bg-card p-6 space-y-4">
              <h3 className="eyebrow mb-4">
                Official Information
              </h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <Building2 className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Registered name</p>
                    <p className="font-semibold">{org.name}</p>
                    <p className="text-sm text-muted-foreground">{org.finnishName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <Flag className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Organisation type</p>
                    <p className="font-medium">{org.type}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <Hash className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Business ID</p>
                    <p className="font-medium font-mono">{org.businessId}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <Globe className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Language of operation</p>
                    <p className="font-medium">{org.language}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <Calendar className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Year of foundation</p>
                    <p className="font-medium">
                      {org.yearOfFoundation}{" "}
                      <span className="text-sm text-muted-foreground">
                        ({new Date().getFullYear() - org.yearOfFoundation} years in operation)
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <MapPin className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Domicile</p>
                    <p className="font-medium">{org.domicile}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact card */}
            <div className="rounded-md border bg-card p-6 space-y-4">
              <h3 className="eyebrow mb-4">
                Contact Information
              </h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <Mail className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <a
                      href={`mailto:${org.contact.email}`}
                      className="font-medium text-primary hover:underline break-all"
                    >
                      {org.contact.email}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <Phone className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <a
                      href={`tel:${org.contact.phone.replace(/\s/g, "")}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {org.contact.phone}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-secondary p-2 shrink-0">
                    <MapPin className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Postal address</p>
                    <p className="font-medium">{org.contact.postalAddress}</p>
                  </div>
                </div>
              </div>

              {/* Quick contact CTA */}
              <div className="mt-6 rounded-md border bg-surface-low p-4 text-sm text-muted-foreground">
                Interested in joining, volunteering, or sponsoring an event?{" "}
                <a
                  href={`mailto:${org.contact.email}`}
                  className="font-medium text-primary hover:underline"
                >
                  Send us an email
                </a>{" "}
                — we'd love to hear from you.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="border-y bg-surface-low py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8 text-center">
          <h2 className="mb-3 font-display text-headline-sm text-foreground">Get in Touch</h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Interested in joining, volunteering, or sponsoring an event? We'd love to
            hear from you. Reach out via our social media channels or email us directly.
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
