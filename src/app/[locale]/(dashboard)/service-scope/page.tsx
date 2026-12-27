'use client';

import { useLocale } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getServiceScopeContent } from '@/lib/portal-content/service-scope';

export default function ServiceScopePage() {
  const locale = useLocale();
  const content = getServiceScopeContent(locale);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{content.title}</h1>
        <p className="text-muted-foreground">{content.subtitle}</p>
      </div>

      {content.sections.map((section) => (
        <Card key={section.id}>
          <CardHeader>
            <CardTitle className="text-xl text-primary">{section.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {section.intro ? <p className="text-sm text-muted-foreground">{section.intro}</p> : null}
            <ul className="list-disc space-y-2 ps-5 text-sm">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-primary">
              {content.implementedLabel}
              <Badge variant="secondary">{content.implemented.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 ps-5 text-sm">
              {content.implemented.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-primary">
              {content.plannedLabel}
              <Badge variant="outline">{content.planned.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 ps-5 text-sm">
              {content.planned.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
