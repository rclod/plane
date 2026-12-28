/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { NodeViewWrapper, NodeViewContent } from "@tiptap/react";
import ts from "highlight.js/lib/languages/typescript";
import { common, createLowlight } from "lowlight";
import { CopyOutline, TickOutline } from "@makeplane/propel/icons";
import type { Editor } from "@tiptap/react";
import { cn, isMermaidLanguage } from "@plane/utils";
import { MermaidDiagram } from "./mermaid-diagram";
import { useCallback, useEffect, useState } from "react";
// ui
import { IconButton } from "@makeplane/propel/components/icon-button";
// types
import type { TCodeBlockAttributes } from "./types";
import { ECodeBlockAttributeNames } from "./types";

// we just have ts support for now
const lowlight = createLowlight(common);
lowlight.register("ts", ts);

type Props = {
  editor: Editor;
  getPos: () => number | undefined;
  node: ProseMirrorNode;
};

export function CodeBlockComponent({ editor, getPos, node }: Props) {
  const [copied, setCopied] = useState(false);
  // derived values
  const attrs = node.attrs as TCodeBlockAttributes;
  const isMermaid = isMermaidLanguage(attrs[ECodeBlockAttributeNames.LANGUAGE]);

  const isSelectionInsideNode = useCallback(() => {
    const nodePosition = getPos();
    if (typeof nodePosition !== "number") return false;
    const { from } = editor.state.selection;
    return from > nodePosition && from < nodePosition + node.nodeSize;
  }, [editor, getPos, node.nodeSize]);

  const [isMermaidSourceVisible, setIsMermaidSourceVisible] = useState(
    () => editor.isEditable && (!node.textContent.trim() || isSelectionInsideNode())
  );

  useEffect(() => {
    if (!editor.isEditable || !isMermaid || isMermaidSourceVisible) return;

    const revealSourceForSelection = () => {
      if (isSelectionInsideNode()) setIsMermaidSourceVisible(true);
    };

    editor.on("selectionUpdate", revealSourceForSelection);
    revealSourceForSelection();
    return () => {
      editor.off("selectionUpdate", revealSourceForSelection);
    };
  }, [editor, isMermaid, isMermaidSourceVisible, isSelectionInsideNode]);

  const copyToClipboard = async (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1000);
    } catch {
      setCopied(false);
    }
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <NodeViewWrapper key={attrs[ECodeBlockAttributeNames.ID]} className="code-block group/code relative">
      {!isMermaid && (
        <div className="pointer-events-none absolute top-2 right-2 z-10 opacity-0 transition-opacity group-focus-within/code:pointer-events-auto group-focus-within/code:opacity-100 group-hover/code:pointer-events-auto group-hover/code:opacity-100 pointer-coarse:pointer-events-auto pointer-coarse:opacity-100">
          <IconButton
            aria-label={copied ? "Copied code" : "Copy code"}
            variant="secondary"
            size="lg"
            icon={copied ? <TickOutline className="text-success-primary" /> : <CopyOutline />}
            onClick={(e) => void copyToClipboard(e)}
          />
        </div>
      )}
      <pre
        className={cn("my-2 rounded-lg bg-layer-3 p-4 text-primary", {
          "mermaid-code-source-hidden": isMermaid && !isMermaidSourceVisible,
        })}
        aria-hidden={isMermaid && !isMermaidSourceVisible}
      >
        <NodeViewContent<"code"> as="code" className="whitespace-pre-wrap" />
      </pre>

      {isMermaid && (
        <MermaidDiagram
          canEdit={editor.isEditable}
          copied={copied}
          isSourceVisible={isMermaidSourceVisible}
          onCopy={(event) => void copyToClipboard(event)}
          onToggleSource={() => setIsMermaidSourceVisible((isVisible) => !isVisible)}
          source={node.textContent}
        />
      )}
    </NodeViewWrapper>
  );
}
