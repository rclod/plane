/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { Editor } from "@tiptap/core";
import { Collaboration } from "@tiptap/extension-collaboration";
import { StarterKit } from "@tiptap/starter-kit";
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { UniqueID } from "@/extensions/unique-id/extension";

const REMOTE = "remote";

describe("two people typing in one block", () => {
  let editors: Editor[] = [];

  afterEach(() => {
    editors.forEach((editor) => editor.destroy());
    editors = [];
  });

  const open = (first: number, second: number) => {
    const seed = new Y.Doc();
    const paragraph = new Y.XmlElement("paragraph");
    paragraph.setAttribute("id", "block-1");
    paragraph.insert(0, [new Y.XmlText("seed")]);
    seed.getXmlFragment("default").insert(0, [paragraph]);

    const docs = [new Y.Doc(), new Y.Doc()];
    docs.forEach((doc, index) => {
      Y.applyUpdate(doc, Y.encodeStateAsUpdate(seed), REMOTE);
      doc.on("update", (update: Uint8Array, origin: unknown) => {
        if (origin !== REMOTE) Y.applyUpdate(docs[1 - index], update, REMOTE);
      });
    });
    editors = docs.map(
      (doc) =>
        new Editor({
          element: document.createElement("div"),
          extensions: [
            StarterKit.configure({ undoRedo: false }),
            UniqueID,
            Collaboration.configure({ document: doc, field: "default" }),
          ],
        })
    );
    editors[0].commands.setTextSelection(1 + first);
    editors[1].commands.setTextSelection(1 + second);
  };

  // Block ids matter: y-tiptap 3.0.7-3.3.2 matched the block by its id and put the
  // caret back at its old offset, so text typed after a remote insert came out reversed.
  it.each([
    ["at the same position", 4, 4],
    ["with the other caret earlier", 4, 2],
    ["with the other caret later", 0, 4],
  ])("keeps each person's text in order %s", (_, first, second) => {
    open(first, second);
    [..."ABCDEF"].forEach((letter, index) => {
      editors[0].view.dispatch(editors[0].state.tr.insertText(letter));
      editors[1].view.dispatch(editors[1].state.tr.insertText("123456"[index]));
    });

    const text = editors[0].getText();
    expect(editors[1].getText()).toBe(text);
    expect(text.replace(/[^A-F]/g, "")).toBe("ABCDEF");
    expect(text.replace(/[^1-6]/g, "")).toBe("123456");
  });
});
