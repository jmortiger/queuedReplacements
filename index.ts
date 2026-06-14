const USER_AGENT = "QueuedReplacements/1.0 (by Aacafah on e621)";

type PrimitiveTypeString = "bigint" | "boolean" | "function" | "number" | "object" | "string" | "symbol" | "undefined";
function errorExit(errorString: string) {
  console.error(`${errorString}; exiting...`);
  process.exit(1);
}
function isOfType(value: any, types: PrimitiveTypeString[]) {
  return new Set(types).has(typeof value);
}

export type ReplacementJsonStrict = {
  // replacement_url: string,
  reason: string,
  source?: string,
  as_pending?: boolean,
  // replacement_file?: string | Blob,
} & ({
  replacement_file: string | Blob,
  replacement_url?: undefined,
} | {
  replacement_file?: undefined,
  replacement_url: string,
});
export type ReplacementJson = ReplacementJsonStrict & {
  [key in keyof ReplacementJsonStrict]: any
};
/** @todo Allow option to delete local file once the request goes through. */
export type ReplacementRequirementsFlat = { post_id: number } & ReplacementJson;
export type ReplacementRequirementsNested = { post_id: number, post_replacement: ReplacementJson };
export type ReplacementRequirements = ReplacementRequirementsFlat | ReplacementRequirementsNested;

console.log("Hello via Bun!");

if ((Bun.env["USER_NAME"] ?? "YOUR_NAME_HERE") === "YOUR_NAME_HERE") {
  errorExit("No User Name provided"); throw new Error("Already exited");
} else if ((Bun.env["API_KEY"] ?? "YOUR_KEY_HERE") === "YOUR_KEY_HERE") {
  errorExit("No API key provided"); throw new Error("Already exited");
}
const AUTH_HEADER = "Basic " + btoa(`${Bun.env["USER_NAME"]}:${Bun.env["API_KEY"]}`);

const file = Bun.file(Bun.argv[2] ?? "");
if (!(await file.exists())) {
  errorExit("No JSON file provided"); throw new Error("Already exited");
}

let replacementsRaw;
try {
  replacementsRaw = await file.json();
  const baseString = "Invalid input JSON format (";
  if (!(replacementsRaw instanceof Array)) {
    errorExit(`${baseString}is not an array)`); throw new Error("Already exited");
  }
  let entries = [];
  for (let i = 0; i < replacementsRaw.length; i++) {
    const replacementRoot = replacementsRaw[i];
    const replacement = replacementRoot?.post_replacement ?? replacementRoot;
    let reasons = [];
    if (!replacementRoot.post_id) reasons.push(`has no post_id`);
    if (typeof replacementRoot.post_id === "string") replacementRoot.post_id = Number.parseInt(replacementRoot.post_id);
    // if (typeof replacementRoot.post_id !== "number") reasons.push(`has no valid post_id`);
    if (!(replacement.replacement_url?.length)) {
      if (typeof replacement.replacement_file !== "string") reasons.push(`has no replacement_url`);
      else {
        replacement.replacement_url = replacement.replacement_file;
        replacement.replacement_file = undefined;
      }
    }
    if (!URL.canParse(replacement.replacement_url) || URL.parse(replacement.replacement_url)!.protocol === "file:") {
      const file = Bun.file(replacement.replacement_url);
      if (await file.exists()) {
        replacement.replacement_file = file;
        replacement.replacement_url = undefined;
      } else reasons.push(`doesn't reference an accessible replacement file`);
    }
    if (!(replacement.reason?.length)) reasons.push(`has no reason`);
    if (!isOfType(replacement.source, ["string", "undefined"])) reasons.push(`has a defined, non-string source`);
    if (!isOfType(replacement.as_pending, ["boolean", "undefined"])) reasons.push(`has a defined, non-boolean as_pending`);

    if (reasons.length > 0) entries.push(`Index ${i} ${reasons.join(", ")}`);
    // Normalize
    else if (entries.length <= 0 && replacement === replacementRoot) {
      replacementsRaw[i] = {
        post_id: replacementRoot.post_id,
        post_replacement: {
          reason: replacementRoot.reason,
          as_pending: replacementRoot.as_pending,
          source: replacementRoot.source,
        },
      }
      if (replacement.replacement_file) replacementsRaw[i].post_replacement.replacement_file = replacementRoot.replacement_file;
      else replacementsRaw[i].post_replacement.replacement_url = replacementRoot.replacement_url;
    }
  }
  if (entries.length > 0) {
    errorExit(`${baseString}${entries.join("; ")})`); throw new Error("Already exited");
  }
} catch (error) {
  errorExit(`ERROR: ${error}`); throw new Error("Already exited");
}
const replacements = replacementsRaw as ReplacementRequirements[];

function makeGetRequest(
  path: string,
  query?: URLSearchParams | string | Record<string, string | readonly string[]> | Iterable<[string, string]> | ReadonlyArray<[string, string]>,
) {
  const u = new URL(`https://e621.net/${path}`);
  if (query) u.search = (new URLSearchParams(query)).toString();
  return new Request({
    url: u.href,
    headers: new Headers({
      "Authorization": AUTH_HEADER,
      "User-Agent": USER_AGENT,
    }),
  });
}
function makeReplacementPostRequest(post_id: number, body?: Bun.BodyInit) {
  return new Request(`https://e621.net/post_replacements.json?post_id=${post_id}`, {
    headers: new Headers({
      "Authorization": AUTH_HEADER,
      "User-Agent": USER_AGENT,
    }),
    body: body,
  });
}
function makePostRequest(path: string, body?: Bun.BodyInit) {
  return new Request(`https://e621.net/${path}`, {
    headers: new Headers({
      "Authorization": AUTH_HEADER,
      "User-Agent": USER_AGENT,
    }),
    body: body,
  });
}
function makeRequest(
  path: string,
  query?: URLSearchParams | string | Record<string, string | readonly string[]> | Iterable<[string, string]> | ReadonlyArray<[string, string]>,
  body?: Bun.BodyInit,
) {
  const u = new URL(`https://e621.net/${path}`);
  if (query) u.search = (new URLSearchParams(query)).toString();
  return new Request({
    url: u.href,
    headers: new Headers({
      "Authorization": AUTH_HEADER,
      "User-Agent": USER_AGENT,
    }),
    body: body,
  });
}

for (let i = 0; i < replacements.length; i++) {
  const replacement = replacements[i]!;
  const replacementJson = ((replacement as any)["replacement_url"]) ? replacement as ReplacementJsonStrict : (replacement as ReplacementRequirementsNested).post_replacement as ReplacementJsonStrict;
  // if (replacementJson.replacement_file) re
  const r = makeReplacementPostRequest(replacement.post_id, replacementJson);
  fetch(r, );
}

