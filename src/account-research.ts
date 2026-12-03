import { load, type CheerioAPI } from 'cheerio';
import { cleanDeep, escapeText, quoteIfInstruction } from './escape-inputs.ts';
import { crawlPublicWebsite } from './public-website.ts';

const MISSING = 'MISSING';
type Missing = typeof MISSING;
type Website = Awaited<ReturnType<typeof crawlPublicWebsite>>;
type ResearchRequest = NonNullable<Parameters<typeof crawlPublicWebsite>[1]>['request'];
type Source = { sourceUrl: string; fetchedAt: string };
type Evidence = Source & { date: string };
type Fact = Evidence & { text: string };
type Leader = Evidence & { name: string; title: string };

export interface AccountResearch {
  domain: string;
  status: Website['status'];
  pages: Source[];
  announcements: Fact[] | Missing;
  products: Fact[] | Missing;
  leaders: Leader[] | Missing;
  technologyAndPartners: Fact[] | Missing;
  priorities: Fact[] | Missing;
}

const NEWS_PATH = /\/(?:news(?:room)?|press(?:[-_]releases?)?|media(?:[-_]center)?|blog|announcements?|updates|company[-_]news)(?:\/|$)/i;
const PRODUCT_PATH = /\/(?:products?|services?|platform|offerings|features|solutions?(?!\/(?:industry|industries|use-cases?|company-size|customer-segments?)(?:\/|$)))(?:\/|$)|\/api(?:[-_]platform|\/docs)?\/?$/i;
const LEADERSHIP_PATH = /\/(?:about(?:[-_]us)?|company|leadership(?:[-_]team)?|executives?|management|our[-_]team|who[-_]we[-_]are)(?:\/|$)/i;
const PARTNER_PATH = /\/(?:partners?(?:hips?)?|integrations?|technology|ecosystem|alliances?|marketplace)(?:\/|$)/i;
const GENERIC_LABEL = /^(?:(?:all|our|explore|view|see|more|read|learn|discover|company|the)\s+)*(?:products?|solutions?|services?|offerings|platform|technology|partners?(?:hips?)?|integrations?|ecosystem|alliances?|marketplace|news(?:room)?|updates|press releases?|blog|announcements?|help|menu|more)(?:\s+(?:overview|details|more|center))?$/i;
const NAVIGATION_LABEL = /^(?:(?:all |our )?features?$|(?:build with|try|download|learn|read|see|view|explore|discover|get started|sign up|join|contact)\b)/i;
const PRODUCT_HEADING = /^(?:our\s+)?(?:products|products and services|product portfolio|product lines)$/i;
const LEADERSHIP_TITLE = /\b(?:chief\s+[\p{L}& ,'-]{1,60}\s+officer|(?:CEO|CFO|COO|CTO|CIO|CMO|CPO|CRO|CISO|CHRO|EVP|SVP|VP)|(?:executive\s+|senior\s+|group\s+)?(?:vice[- ]president|president)|(?:group\s+)?managing director|managing partner|head of [\p{L}]|(?:co[- ]?)?founder|chair(?:person|man|woman)?|general counsel)\b/iu;
const PERSON_NAME = /^[\p{Lu}\p{Lt}][\p{L}\p{M}.'’\-]+(?: +[\p{L}\p{M}.'’\-]+){1,5}$/u;
const PRIORITY_SIGNAL = /\b(?:our (?:strategic\s+)?(?:priorities|priority|focus|goal|strategy|commitment|objective)\s+(?:is|are|include)|we (?:are committed to|are investing in|are focused on|aim to|prioriti[sz]e|plan to|will invest in|intend to))\b/i;
const PRIORITY_HEADING = /^(?:(?:our|business|company|strategic|corporate)\s+)*(?:strategic priorities|priorities|strategy|focus areas|strategic objectives|commitments)$/i;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function visibleText(value: unknown, max = 240): string {
  if (typeof value !== 'string') return '';
  const text = cleanDeep(value).replace(/[–—]/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < 2 || text.length > max || !/\p{L}/u.test(text)) return '';
  if (quoteIfInstruction(text.replace(/^“|”$/g, '')) !== text.replace(/^“|”$/g, '')) return '';
  // Keep contact information and embedded links out of research evidence.
  if (/@|\b(?:https?:\/\/|www\.|mailto:|tel:)|[<>]|\b\d{7,}\b|(?:\+?\d[(). -]*){7,}/i.test(text)) return '';
  return text;
}

function publicationDate(value: unknown): string {
  if (typeof value !== 'string') return MISSING;
  const text = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:$|T\d{2}:)/.exec(text);
  const dayFirst = /^(\d{1,2})\s+([a-z]{3,9})\.?\s+(\d{4})$/i.exec(text);
  const monthFirst = /^([a-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/i.exec(text);
  const monthName = dayFirst?.[2] ?? monthFirst?.[1] ?? '';
  const month = MONTHS.findIndex(name => monthName.toLowerCase() === name || monthName.toLowerCase() === name.slice(0, 3));
  const year = Number(iso?.[1] ?? dayFirst?.[3] ?? monthFirst?.[3]);
  const monthNumber = iso ? Number(iso[2]) : month + 1;
  const day = Number(iso?.[3] ?? dayFirst?.[1] ?? monthFirst?.[2]);
  if (!Number.isFinite(year) || year < 1900 || monthNumber < 1 || monthNumber > 12 || day < 1 || day > 31) return MISSING;
  const date = new Date(Date.UTC(year, monthNumber - 1, day));
  return date.getUTCMonth() === monthNumber - 1 ? date.toISOString().slice(0, 10) : MISSING;
}

function structuredItems($: CheerioAPI): Record<string, unknown>[] {
  const items: Record<string, unknown>[] = [];
  for (const script of $('script[type="application/ld+json"]').toArray()) {
    let item: unknown;
    try {
      item = JSON.parse($(script).text());
    } catch {
      continue;
    }
    const pending = [item];
    while (pending.length && items.length < 200) {
      const value = pending.pop();
      if (Array.isArray(value)) {
        for (const child of value) pending.push(child);
      } else if (value && typeof value === 'object') {
        const entry = value as Record<string, unknown>;
        if (entry['@type']) items.push(entry);
        for (const key of ['@graph', 'mainEntity', 'employee', 'founder', 'itemListElement', 'item']) pending.push(entry[key]);
      }
    }
  }
  return items;
}

function hasType(item: Record<string, unknown>, types: readonly string[]): boolean {
  const raw = item['@type'];
  return (Array.isArray(raw) ? raw : [raw]).some(type => typeof type === 'string' && types.includes(type.split('/').pop() ?? ''));
}

function pathname(href: string | undefined, base: string): string {
  if (!href) return '';
  try {
    const target = new URL(href, base);
    const source = new URL(base);
    if (target.protocol === 'https:' && target.hostname.replace(/^www\./, '') === source.hostname.replace(/^www\./, '')) return target.pathname;
  } catch {
    return '';
  }
  return '';
}

function topFacts<T extends Evidence>(items: T[], key: (item: T) => string, limit = 8): T[] | Missing {
  const unique = new Map<string, T>();
  for (const item of items) {
    const label = key(item).toLowerCase();
    const existing = unique.get(label);
    if (!existing || (existing.date === MISSING && item.date !== MISSING)) unique.set(label, item);
  }
  return unique.size ? [...unique.values()].slice(0, limit) : MISSING;
}

export function extractAccountResearch(website: Website): AccountResearch {
  const announcements: Fact[] = [];
  const products: Fact[] = [];
  const leaders: Leader[] = [];
  const technologyAndPartners: Fact[] = [];
  const productLinks: Fact[] = [];
  const partnerLinks: Fact[] = [];
  const priorities: Fact[] = [];
  const pages: Source[] = [];

  for (const page of website.pages) {
    const source = { sourceUrl: page.url, fetchedAt: page.fetchedAt };
    pages.push(source);
    const $ = load(page.html);
    const items = structuredItems($);
    const path = new URL(page.url).pathname;
    const metadataDate = publicationDate($('meta[property="article:published_time"], meta[itemprop="datePublished"]').first().attr('content'));
    $('script, style, template, noscript, [hidden], [aria-hidden="true"], form, footer, address, [itemprop="author"]').remove();
    $('a[href^="mailto:" i], a[href^="tel:" i]').remove();
    const main = $('main, [role="main"]').first();
    const content = main.length ? main : $('body');
    const heading = visibleText(content.find('h1').first().text());
    const articleHeading = content.find('h1').first().closest('header, article');
    const visibleDate = NEWS_PATH.test(path) && heading ? articleHeading.find('time, [itemprop="datePublished"], span, p')
      .toArray().slice(0, 30).map(node => {
        const value = $(node);
        return publicationDate(value.attr('datetime') ?? value.attr('content') ?? value.text());
      }).find(date => date !== MISSING) : undefined;
    const published = metadataDate !== MISSING ? metadataDate : visibleDate ?? MISSING;
    const add = (target: Fact[], raw: unknown, date: string = published) => {
      const text = visibleText(raw);
      if (text && !GENERIC_LABEL.test(text)) target.push({ ...source, text, date });
    };
    const addLeader = (rawName: unknown, rawTitle: unknown) => {
      const name = visibleText(rawName, 80);
      const title = visibleText(rawTitle, 100);
      if (PERSON_NAME.test(name) && LEADERSHIP_TITLE.test(title) && !/[.!?:;] /.test(title)) leaders.push({ ...source, name, title, date: published });
    };

    for (const item of items) {
      if (hasType(item, ['Product', 'SoftwareApplication', 'Service'])) add(products, item.name);
      if (LEADERSHIP_PATH.test(path) && hasType(item, ['Person'])) addLeader(item.name, item.jobTitle);
      if (hasType(item, ['NewsArticle', 'PressRelease', 'BlogPosting', 'Article'])) {
        const articleDate = publicationDate(item.datePublished);
        const articleTitle = visibleText(item.headline);
        const entity = item.mainEntityOfPage;
        const identity = item.url ?? (entity && typeof entity === 'object' ? (entity as Record<string, unknown>)['@id'] : entity);
        const articlePath = typeof identity === 'string' ? pathname(identity, page.url) : '';
        if (articleDate !== MISSING && (articlePath === path || (!identity && heading && articleTitle === heading))) add(announcements, articleTitle, articleDate);
      }
    }

    if (PRODUCT_PATH.test(path)) add(products, heading);
    for (const headingNode of content.find('h1, h2, h3').slice(0, 80).toArray()) {
      const title = $(headingNode);
      if (!PRODUCT_HEADING.test(visibleText(title.text()))) continue;
      const section = title.closest('section');
      const group = section.length ? section : title.parent();
      for (const label of group.find('h2, h3, h4').slice(0, 12).toArray()) {
        if (label !== headingNode) add(products, $(label).text());
      }
    }
    if (PARTNER_PATH.test(path)) {
      add(technologyAndPartners, $('title').first().text() || heading);
      for (const label of content.find('h2, h3, h4').slice(0, 80).toArray()) {
        const title = visibleText($(label).text());
        if (/\b(?:partners?|integrations?|technology|alliances?)\b/i.test(title) && !/[?!]$/.test(title)) add(technologyAndPartners, title);
      }
    }

    // Links on contextual product or partner paths can name items on a public index.
    for (const link of $('a[href]').slice(0, 200).toArray()) {
      const anchor = $(link);
      const target = pathname(anchor.attr('href'), page.url);
      if (!target || target === path) continue;
      const named = anchor.find('h2, h3, h4, [itemprop="name"], [class*="linktitle" i], [class*="card-title" i]').first().text();
      const label = visibleText(named || anchor.attr('aria-label') || anchor.text() || anchor.find('img[alt]').first().attr('alt'), 100);
      if (NAVIGATION_LABEL.test(label)) continue;
      if (PRODUCT_PATH.test(target)) add(productLinks, label, MISSING);
      if (PARTNER_PATH.test(target)) add(partnerLinks, label, MISSING);
    }

    if (NEWS_PATH.test(path)) {
      if (published !== MISSING) add(announcements, heading, published);

      for (const cardHeading of content.find('h2, h3, h4').slice(0, 80).toArray()) {
        const element = $(cardHeading);
        const title = visibleText(element.text());
        if (!title) continue;
        for (const card of element.parentsUntil('main, body').slice(0, 4).toArray()) {
          const section = $(card);
          if (section.find('h1, h2, h3, h4').length !== 1) break;
          const times = section.find('time, [itemprop="datePublished"], [class*="date" i]');
          for (const candidate of times.toArray()) {
            const dateNode = $(candidate);
            const date = publicationDate(dateNode.attr('datetime') ?? dateNode.attr('content') ?? dateNode.text());
            if (date !== MISSING) add(announcements, title, date);
          }
          if (times.length) break;
        }
      }
    }

    if (LEADERSHIP_PATH.test(path) || /\b(?:leadership|management team|executive team)\b/i.test(heading)) {
      for (const nameNode of content.find('[itemprop="name"], h2, h3, h4, [class*="name" i]').slice(0, 100).toArray()) {
        const element = $(nameNode);
        const candidate = visibleText(element.text(), 80);
        if (!PERSON_NAME.test(candidate)) continue;
        for (const card of element.parentsUntil('main, body').slice(0, 3).toArray()) {
          const section = $(card);
          if (section.find('h1, h2, h3, h4').length > 1) break;
          const roles = section.find('[itemprop="jobTitle"], [class*="role" i], [class*="title" i], small, p').toArray()
            .map(role => visibleText($(role).text(), 100))
            .filter(role => role !== candidate && LEADERSHIP_TITLE.test(role) && !role.includes(candidate));
          const unique = [...new Set(roles)];
          if (unique.length === 1) addLeader(candidate, unique[0]);
          if (unique.length) break;
        }
      }
    }

    for (const paragraph of content.find('p, li').slice(0, 180).toArray()) {
      const element = $(paragraph);
      if (element.closest('nav').length || (!main.length && element.closest('header').length)) continue;
      const raw = element.text().replace(/\s+/g, ' ').trim();
      const group = element.closest('ul, ol');
      const previousHeading = (group.length ? group : element).prevAll('h1, h2, h3, h4').first().text().trim();
      if (PRIORITY_SIGNAL.test(raw) || PRIORITY_HEADING.test(previousHeading)) add(priorities, raw);
    }
  }

  announcements.sort((a, b) => b.date.localeCompare(a.date));
  return {
    domain: website.domain,
    status: website.status,
    pages,
    announcements: topFacts(announcements, fact => fact.text),
    products: topFacts([...products, ...productLinks], fact => fact.text),
    leaders: topFacts(leaders, leader => leader.name + ' ' + leader.title),
    technologyAndPartners: topFacts([...technologyAndPartners, ...partnerLinks], fact => fact.text),
    priorities: topFacts(priorities, fact => fact.text),
  };
}

export async function lookupAccountResearch(domain: string, options: { request?: ResearchRequest } = {}): Promise<AccountResearch> {
  return extractAccountResearch(await crawlPublicWebsite(domain, { focus: 'revenue', request: options.request }));
}

function citation(fact: Evidence): string {
  // The crawler supplies the verified public HTTPS URL. Encode Markdown delimiters in it.
  const url = fact.sourceUrl.replace(/[<>]/g, ch => encodeURIComponent(ch));
  return `[Source](<${url}>). Published ${fact.date}. Fetched ${fact.fetchedAt}.`;
}

export function formatAccountResearch(research: AccountResearch): string {
  const lines = ['# Public account research', '', `Domain ${escapeText(research.domain)}.`];
  if (research.status === 'unavailable') lines.push('No public page could be retrieved.');
  const groups: Array<[string, string[] | Missing]> = [
    ['Latest dated announcements found', research.announcements === MISSING ? MISSING : research.announcements.map(fact => `${escapeText(fact.text)}. ${citation(fact)}`)],
    ['Products', research.products === MISSING ? MISSING : research.products.map(fact => `${escapeText(fact.text)}. ${citation(fact)}`)],
    ['Published leaders and job titles', research.leaders === MISSING ? MISSING : research.leaders.map(leader => `${escapeText(leader.name)}, ${escapeText(leader.title)}. ${citation(leader)}`)],
    ['Technology and partners', research.technologyAndPartners === MISSING ? MISSING : research.technologyAndPartners.map(fact => `${escapeText(fact.text)}. ${citation(fact)}`)],
    ['Stated priorities', research.priorities === MISSING ? MISSING : research.priorities.map(fact => `${escapeText(fact.text)}. ${citation(fact)}`)],
  ];
  for (const [heading, facts] of groups) {
    lines.push('', `## ${heading}`, '', ...(facts === MISSING ? [MISSING] : facts.map(fact => `- ${fact}`)));
  }
  return lines.join('\n');
}

const SALES_QUESTIONS: Record<string, [string, string, string, string]> = {
  discovery_question_bank: [
    'How does this announcement affect the work your team wants to change?',
    'What does success for this stated priority look like to your team?',
    'What does your team need to confirm about how this offering or technology works alongside your current process?',
    'Who owns this decision, and which functions should be represented in discovery?',
  ],
  deal_strategy_coach: [
    'Verify with your champion whether the announced change affects scope or timing.',
    'Ask which team owns the stated priority and which measure its decision maker will use.',
    'Confirm whether this offering or technology affects evaluation criteria.',
    'Verify which role owns scope and budget with your existing contact.',
  ],
  account_plan_builder: [
    'Test whether this announcement changes the account plan at the next agreed review.',
    'Identify the team responsible for the stated priority and confirm its success measure before proposing expansion.',
    'Check whether this offering or technology belongs in the expansion review.',
    'Confirm whether this role is involved before adding it to the power map.',
  ],
};

export function formatAccountResearchActions(tool: string, research: AccountResearch): string {
  const prompts = SALES_QUESTIONS[tool];
  const lines = ['## Public account evidence', ''];
  if (research.status === 'unavailable') return lines.concat('MISSING. No public page could be retrieved.').join('\n');
  const facts = [research.announcements, research.priorities, research.technologyAndPartners === MISSING ? research.products : research.technologyAndPartners];
  for (const [index, matches] of facts.entries()) {
    if (matches === MISSING) continue;
    const fact = matches[0];
    lines.push(`- ${escapeText(fact.text)}. ${citation(fact)} ${prompts[index]}`);
  }
  if (research.leaders !== MISSING) {
    const leader = research.leaders[0];
    lines.push(`- Published role ${escapeText(leader.title)}. ${citation(leader)} ${prompts[3]}`);
  }
  if (lines.length === 2) lines.push('MISSING. The pages fetched did not provide a statement for these actions.');
  return lines.join('\n');
}
