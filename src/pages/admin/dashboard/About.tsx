import React from 'react';
import {
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  UserCircle2,
  Building2,
  ArrowUpRight,
  Globe,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { Button } from '@/components/ui/button';

const ADMIN_VERSION = 'V2.6.0';
const ADMIN_LAST_UPDATED = '26 December 2026';

const SOCIAL_LINKS = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/ghataksportsacademy',
    icon: Instagram,
    hoverColor: 'group-hover:text-pink-500',
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/ghataksportsacademy',
    icon: Facebook,
    hoverColor: 'group-hover:text-blue-500',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@ghatakgsai',
    icon: Youtube,
    hoverColor: 'group-hover:text-red-500',
  },
  {
    label: 'X (Twitter)',
    href: 'https://x.com/ghataksportsacademy',
    icon: Twitter,
    hoverColor: 'group-hover:text-sky-500',
  },
];

export default function About() {
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="About"
        description="Academy contacts, project credits and release details."
        actions={
          <Button asChild variant="outline">
            <a href="/" target="_blank" rel="noreferrer">
              <Globe />
              View website
              <ArrowUpRight />
            </a>
          </Button>
        }
      />
      <div className="grid gap-4 xl:grid-cols-3">
        <section className="admin-panel p-4 sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center gap-4">
            <img
              src="/assets/images/logo.webp"
              alt=""
              className="h-16 w-16 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">
                Ghatak Sports Academy India
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Founded by Nitesh Yadav, owner and head coach.
              </p>
            </div>
          </div>
          <h3 className="mb-3 mt-6 text-sm font-semibold">
            Official social channels
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {SOCIAL_LINKS.map(({ label, href, icon: Icon, hoverColor }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="group flex min-w-0 items-center gap-3 rounded-xl border px-3 py-3 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <Icon
                  className={'h-5 w-5 text-muted-foreground ' + hoverColor}
                />
                {label}
                <ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground group-hover:text-primary" />
              </a>
            ))}
          </div>
        </section>
        <section className="admin-panel p-4 sm:p-6">
          <h2 className="font-semibold">Admin portal</h2>
          <dl className="my-4 space-y-2 border-b pb-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Version</dt>
              <dd className="font-medium">{ADMIN_VERSION}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Last update</dt>
              <dd className="font-medium">{ADMIN_LAST_UPDATED}</dd>
            </div>
          </dl>
          <h3 className="mb-2 text-sm font-semibold">Project credits</h3>
          {[
            {
              name: 'Sarwan Yadav',
              role: 'Creator',
              href: 'https://github.com/devsarwan',
              icon: UserCircle2,
            },
            {
              name: 'EllowDigital',
              role: 'Organisation',
              href: 'https://ellowdigital.space',
              icon: Building2,
            },
          ].map(({ name, role, href, icon: Icon }) => (
            <a
              key={name}
              className="flex items-center gap-3 rounded-lg py-2 text-sm hover:text-primary"
              href={href}
              target="_blank"
              rel="noreferrer"
            >
              <Icon className="h-5 w-5 text-muted-foreground" />
              <div>
                <span className="block font-medium">{name}</span>
                <span className="text-xs text-muted-foreground">{role}</span>
              </div>
              <ArrowUpRight className="ml-auto h-4 w-4" />
            </a>
          ))}
        </section>
      </div>
    </div>
  );
}
