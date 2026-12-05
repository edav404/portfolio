import { describe, expect, it } from "vitest";
import { maskSecret, missingKeys, parseEnv, redact } from "../../scripts/lib/deploy-env.mjs";

describe("parseEnv", () => {
  it("lee claves, ignora comentarios y líneas vacías y quita comillas", () => {
    const values = parseEnv(`# comentario\n\nA=1\nexport B = "dos palabras"\nC='x'\nD=valor # nota\nE=\n`);
    expect(values).toEqual({ A: "1", B: "dos palabras", C: "x", D: "valor", E: "" });
  });

  it("tolera CRLF y BOM, y conserva los '=' del valor", () => {
    expect(parseEnv("﻿T=abc=def\r\nU=1\r\n")).toEqual({ T: "abc=def", U: "1" });
  });
});

describe("missingKeys", () => {
  it("lista las claves obligatorias ausentes o vacías", () => {
    expect(missingKeys({ COOLIFY_URL: "https://x", COOLIFY_TOKEN: "" })).toEqual(["COOLIFY_TOKEN", "COOLIFY_APP_UUID"]);
    expect(missingKeys({ COOLIFY_URL: "a", COOLIFY_TOKEN: "b", COOLIFY_APP_UUID: "c" })).toEqual([]);
  });
});

describe("maskSecret y redact", () => {
  it("no revela ningún carácter del secreto", () => {
    const secret = "1|supersecreto";
    expect(maskSecret(secret)).not.toContain("secreto");
    expect(maskSecret(secret)).not.toContain("1|");
    expect(maskSecret(undefined)).toBe("(vacío)");
  });

  it("redact tapa los secretos dentro de un mensaje", () => {
    expect(redact("fallo con Bearer abcd1234 en abcd1234", ["abcd1234", undefined])).toBe("fallo con Bearer ****** en ******");
  });
});
