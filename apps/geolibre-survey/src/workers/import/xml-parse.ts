import { DOMParser } from "@xmldom/xmldom";

/** Parse XML in workers where browser DOMParser may be unavailable. */
export function parseXmlDocument(buffer: ArrayBuffer): Document {
  const text = new TextDecoder("utf-8").decode(buffer);
  const doc = new DOMParser().parseFromString(text, "text/xml");
  const errors = doc.getElementsByTagName("parsererror");
  if (errors.length > 0) {
    throw new Error("Invalid XML");
  }
  return doc;
}
