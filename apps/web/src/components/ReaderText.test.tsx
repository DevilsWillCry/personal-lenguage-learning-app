import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReaderText } from "./ReaderText";

describe("ReaderText", () => {
  it("renders HTML literally, never as elements", () => {
    const body = "<img src=x onerror=alert(1)>";
    const { container } = render(<ReaderText body={body} knownLemmas={{}} onSelect={() => undefined} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe(body);
  });

  it("classes words by item status (known, learning, unknown) using the lemma", () => {
    render(
      <ReaderText
        body="We deployed it. Tests passed. Coffee helps."
        knownLemmas={{ deploy: "consolidating", test: "mastered", pass: "learned" }}
        onSelect={() => undefined}
      />,
    );
    expect(screen.getByText("deployed")).toHaveClass("learning");
    expect(screen.getByText("Tests")).toHaveClass("known");
    expect(screen.getByText("passed")).toHaveClass("known");
    expect(screen.getByText("Coffee")).toHaveClass("unknown");
  });

  it("marks deploy as learning when consolidating", () => {
    render(<ReaderText body="Deploy now." knownLemmas={{ deploy: "consolidating" }} onSelect={() => undefined} />);
    expect(screen.getByText("Deploy")).toHaveClass("learning");
  });

  it("tapping a word selects it with its sentence and offset", () => {
    const onSelect = vi.fn();
    render(<ReaderText body="Hello there. We deployed it." knownLemmas={{}} onSelect={onSelect} />);
    fireEvent.click(screen.getByText("deployed"));
    expect(onSelect).toHaveBeenCalledWith({ term: "deployed", sentence: "We deployed it.", offset: 16 });
  });
});
