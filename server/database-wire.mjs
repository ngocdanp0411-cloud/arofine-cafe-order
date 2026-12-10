// A small, explicit wire format for bytea. Business JSON remains stored as text.
export function encodeValue(value) {
  if (value instanceof Uint8Array) {
    let binary = "";
    for (let i = 0; i < value.length; i += 32768)
      binary += String.fromCharCode(...value.subarray(i, i + 32768));
    return { $bytes: btoa(binary) };
  }
  return value;
}
export function decodeValue(value) {
  if (value && typeof value === "object" && Object.keys(value).length === 1 && typeof value.$bytes === "string")
    return Uint8Array.from(atob(value.$bytes), (c) => c.charCodeAt(0));
  return value;
}
