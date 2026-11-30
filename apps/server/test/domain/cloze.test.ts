import { describe, expect, it } from "vitest";
import { buildClozeExercises } from "../../src/reading/cloze";

describe("buildClozeExercises", () => {
  it("blanks the first inflected form of the lemma and accepts it as written", () => {
    const [c, ...rest] = buildClozeExercises("We deployed it yesterday. Deploying is easy.", [{ itemId: "1", lemma: "deploy" }]);
    expect(rest).toHaveLength(0);
    expect(c).toEqual({ itemId: "1", sentence: "We deployed it yesterday.", blanked: "We ____ it yesterday.", accepted: ["deployed"] });
  });

  it("skips terms that do not occur and caps at max", () => {
    const body = "Cats sleep. Dogs bark. Birds sing. Fish swim. Cows moo. Owls hoot.";
    const terms = ["cat", "zebra", "dog", "bird", "fish", "cow", "owl"].map((lemma, i) => ({ itemId: String(i), lemma }));
    const out = buildClozeExercises(body, terms);
    expect(out.map((c) => c.itemId)).toEqual(["0", "2", "3", "4", "5"]);
    expect(buildClozeExercises(body, terms, 2)).toHaveLength(2);
  });

  it("blanks a multi-word expression across its words", () => {
    const [c] = buildClozeExercises("Later they rolled back the release.", [{ itemId: "x", lemma: "roll back" }]);
    expect(c).toMatchObject({ blanked: "Later they ____ the release.", accepted: ["rolled back"] });
  });
});
