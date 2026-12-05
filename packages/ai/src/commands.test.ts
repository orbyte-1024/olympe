import { describe, expect, it } from "vitest";
import { parseCommands } from "./commands";

describe("parseCommands", () => {
  it.each([
    ["Passe l’interface en malgache", [{ type: "set_language", locale: "mg" }]],
    ["Switch to Malagasy", [{ type: "set_language", locale: "mg" }]],
    ["Ataovy teny anglisy", [{ type: "set_language", locale: "en" }]],
    ["Remets en français", [{ type: "set_language", locale: "fr" }]],
  ])("changes the language: %s", (input, expected) => {
    expect(parseCommands(input)).toEqual(expected);
  });

  it.each([
    ["Agrandis le texte", 1],
    ["Make the text bigger", 1],
    ["Je veux un texte plus gros", 1],
    ["Ataovy lehibe ny soratra", 1],
    ["Make the font smaller", -1],
    ["Texte plus petit s’il te plaît", -1],
  ])("changes the text size: %s", (input, step) => {
    expect(parseCommands(input)).toEqual([{ type: "change_text_size", step }]);
  });

  it.each(["Lis cette page", "Read this page", "Vakio ity pejy ity"])("reads the page: %s", (input) => {
    expect(parseCommands(input)).toEqual([{ type: "read_page" }]);
  });

  it.each(["Arrête la lecture", "Stop reading", "Ajanony"])("stops reading: %s", (input) => {
    expect(parseCommands(input)).toEqual([{ type: "stop_reading" }]);
  });

  it("combines commands", () => {
    expect(parseCommands("Lis la page en anglais")).toEqual([
      { type: "set_language", locale: "en" },
      { type: "read_page" },
    ]);
  });

  it("returns nothing for questions it cannot act on", () => {
    expect(parseCommands("Qui a conçu Olympe ?")).toEqual([]);
    expect(parseCommands("Quelles langues sont disponibles ?")).toEqual([]);
  });
});
