import {
  atlasMessagesEn,
  atlasMessagesFr,
  atlasMessagesMg,
  type AtlasMessages,
} from "@olympe/atlas";
import { atlasLocaleSchema, type AtlasLocale } from "@olympe/contracts";

const dictionaries: Record<AtlasLocale, AtlasMessages> = {
  en: atlasMessagesEn,
  fr: atlasMessagesFr,
  mg: atlasMessagesMg,
};

export function detectAtlasLocale(): AtlasLocale {
  const language = new Intl.DateTimeFormat().resolvedOptions().locale.split("-")[0];
  const parsed = atlasLocaleSchema.safeParse(language);
  return parsed.success ? parsed.data : "fr";
}

function readMessage(locale: AtlasLocale, path: string): string {
  let value: unknown = dictionaries[locale];
  for (const part of path.split(".")) {
    if (typeof value !== "object" || value === null || !(part in value)) {
      throw new Error(`Unknown Atlas message "${path}" for locale "${locale}".`);
    }
    value = (value as Record<string, unknown>)[part];
  }
  if (typeof value !== "string") {
    throw new Error(`Atlas message "${path}" is not a string.`);
  }
  return value;
}

function matchingBrace(value: string, start: number): number {
  let depth = 0;
  for (let index = start; index < value.length; index += 1) {
    if (value[index] === "{") depth += 1;
    if (value[index] === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  throw new Error("Unclosed brace in an Atlas message.");
}

function selectPluralBranch(
  body: string,
  locale: AtlasLocale,
  count: number,
): string {
  const branches = new Map<string, string>();
  const branchPattern = /(=?[\w-]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = branchPattern.exec(body)) !== null) {
    const open = body.indexOf("{", match.index);
    const close = matchingBrace(body, open);
    branches.set(match[1]!, body.slice(open + 1, close));
    branchPattern.lastIndex = close + 1;
  }

  const exact = branches.get(`=${count}`);
  const category = new Intl.PluralRules(locale).select(count);
  const selected = exact ?? branches.get(category) ?? branches.get("other");
  if (selected === undefined) {
    throw new Error(`Atlas plural message has no branch for "${category}".`);
  }
  return selected.replaceAll("#", String(count));
}

function renderPlurals(
  message: string,
  locale: AtlasLocale,
  values: Record<string, string | number>,
): string {
  const pluralStart = /\{(\w+),\s*plural,\s*/g;
  let result = message;
  let match: RegExpExecArray | null;
  while ((match = pluralStart.exec(result)) !== null) {
    const open = result.indexOf("{", match.index);
    const close = matchingBrace(result, open);
    const count = values[match[1]!];
    if (typeof count !== "number") {
      throw new Error(`Atlas plural message "${match[1]}" requires a number.`);
    }
    const bodyStart = match.index + match[0].length;
    const body = result.slice(bodyStart, close);
    const rendered = selectPluralBranch(body, locale, count);
    result = `${result.slice(0, match.index)}${rendered}${result.slice(close + 1)}`;
    pluralStart.lastIndex = 0;
  }
  return result.replace(/\{(\w+)\}/g, (_placeholder, key: string) => {
    const value = values[key];
    if (value === undefined) {
      throw new Error(`Atlas message placeholder "${key}" has no value.`);
    }
    return String(value);
  });
}

export function atlasMessage(
  locale: AtlasLocale,
  path: string,
  values: Record<string, string | number> = {},
): string {
  return renderPlurals(readMessage(locale, path), locale, values);
}
