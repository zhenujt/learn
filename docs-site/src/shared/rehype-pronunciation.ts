import type { Element, ElementContent, Root, Text } from "hast";
import { SpokenEnglish } from "./spoken-text";

interface TextSlice {
  node: Text;
  parent: Element;
  start: number;
}

/** Places pronunciation markers directly after each English clause in learning prose. */
export class PronunciationMarker {
  private static readonly excluded = new Set(["a", "button", "audio", "video", "script", "style", "svg", "code", "pre"]);
  private static readonly blocks = new Set(["p", "li", "td", "th", "blockquote"]);
  private static readonly nested = new Set(["ul", "ol", "table", "div", "details", "section", "h1", "h2", "h3", "h4", "h5", "h6"]);

  /**
   * Visits the tree and marks every prose block that contains no nested block.
   * @param node Current tree node.
   */
  public static visit(node: Root | Element): void {
    if (node.type === "element" && this.excluded.has(node.tagName)) return;
    const containsBlock = node.children.some((child) => child.type === "element" && this.blocks.has(child.tagName));
    for (const child of [...node.children]) {
      if (child.type === "element") this.visit(child);
    }
    if (node.type === "element" && this.blocks.has(node.tagName) && !containsBlock) this.mark(node);
  }

  private static mark(block: Element): void {
    const slices: TextSlice[] = [];
    let text = "";
    const collect = (element: Element) => {
      for (const child of element.children) {
        if (child.type === "text") {
          slices.push({ node: child, parent: element, start: text.length });
          text += child.value;
        } else if (child.type === "element") {
          // Nested lists and blocks are marked on their own; reading them here would duplicate markers.
          if (this.nested.has(child.tagName) || this.blocks.has(child.tagName)) text += "\n";
          // Links and inline code stand in as a word, so their clause is still judged as a whole.
          else if (this.excluded.has(child.tagName)) text += child.tagName === "code" ? "\u200b" : " ";
          else collect(child);
        }
      }
    };
    collect(block);
    for (const clause of SpokenEnglish.clauses(text).reverse()) {
      const slice = [...slices].reverse().find((item) => item.start < clause.end);
      if (!slice) continue;
      const offset = Math.min(clause.end - slice.start, slice.node.value.length);
      const marker: ElementContent = {
        type: "element",
        tagName: "button",
        properties: { "data-pronunciation": clause.speech },
        children: [],
      };
      const index = slice.parent.children.indexOf(slice.node);
      const rest = slice.node.value.slice(offset);
      slice.node.value = slice.node.value.slice(0, offset);
      slice.parent.children.splice(index + 1, 0, marker, ...(rest ? [{ type: "text", value: rest } as Text] : []));
    }
  }
}

/**
 * Adds pronunciation markers to learning prose without changing source Markdown.
 * @returns A HAST transformer used after raw HTML parsing.
 */
export function rehypePronunciation() {
  return (tree: Root) => PronunciationMarker.visit(tree);
}
