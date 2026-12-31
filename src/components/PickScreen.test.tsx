import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CATEGORY_LABELS } from "@/components/ActivityCard";
import { PickScreen } from "@/components/PickScreen";
import { activities } from "@/data/activities";

const RELAXED_NOTE = "Nothing matched exactly. This is the closest.";

const nav = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const state = { url: "/pick" };
  const push = vi.fn();
  return {
    state,
    push,
    getUrl() {
      return state.url;
    },
    go(url: string) {
      state.url = url;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reset() {
      listeners.clear();
      state.url = "/pick";
      push.mockClear();
    },
  };
});

vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  return {
    useRouter: () => ({
      push: (url: string) => {
        nav.push(url);
        nav.go(url);
      },
    }),
    useSearchParams: () => {
      const url = useSyncExternalStore(nav.subscribe, nav.getUrl);
      return new URLSearchParams(url.split("?")[1] ?? "");
    },
  };
});

vi.mock("next/link", () => ({
  default: function MockLink({
    href,
    children,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    children: ReactNode;
  }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

function activityFromTitle(title: string | null) {
  const activity = activities.find((item) => item.title === title);
  if (!activity) {
    throw new Error(`No activity found with title "${title}"`);
  }
  return activity;
}

function shownTitle(): string | null {
  return screen.getByRole("heading", { level: 2 }).textContent;
}

function group(name: string) {
  return screen.getByRole("group", { name });
}

beforeEach(() => {
  nav.reset();
  localStorage.clear();
  // Always the first match not shown lately, and never a game.
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PickScreen", () => {
  it("shows four optional questions, each starting on Any", () => {
    render(<PickScreen />);

    const mood = group("How are you feeling?");
    expect(within(mood).getByRole("radio", { name: "Any" })).toBeChecked();
    for (const label of [
      "Bored",
      "Tired",
      "Motivated",
      "Adventurous",
      "Lonely",
    ]) {
      expect(
        within(mood).getByRole("radio", { name: label }),
      ).not.toBeChecked();
    }

    const time = group("How much time do you have?");
    expect(within(time).getByRole("radio", { name: "Any" })).toBeChecked();
    for (const label of ["5 min", "15 min", "30 min", "60 min", "120 min"]) {
      expect(
        within(time).getByRole("radio", { name: label }),
      ).not.toBeChecked();
    }

    const social = group("Alone or with people?");
    expect(within(social).getByRole("radio", { name: "Any" })).toBeChecked();
    for (const label of ["Alone", "With people"]) {
      expect(
        within(social).getByRole("radio", { name: label }),
      ).not.toBeChecked();
    }

    const budget = group("What is your budget?");
    expect(within(budget).getByRole("radio", { name: "Any" })).toBeChecked();
    for (const label of ["Free", "Low cost"]) {
      expect(
        within(budget).getByRole("radio", { name: label }),
      ).not.toBeChecked();
    }

    // Any is the first option in every question.
    for (const name of [
      "How are you feeling?",
      "How much time do you have?",
      "Alone or with people?",
      "What is your budget?",
    ]) {
      expect(within(group(name)).getAllByRole("radio")[0]).toHaveAccessibleName(
        "Any",
      );
    }

    expect(
      screen.getByRole("button", { name: "Pick for me" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });

  it("puts the chosen answers in the URL and shows a matching activity", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    const region = screen.getByRole("region", { name: "Suggested activity" });
    expect(region).toHaveAttribute("aria-live", "polite");

    await user.click(screen.getByRole("radio", { name: "Tired" }));
    await user.click(screen.getByRole("radio", { name: "15 min" }));
    await user.click(screen.getByRole("radio", { name: "Alone" }));
    await user.click(screen.getByRole("radio", { name: "Free" }));
    await user.click(screen.getByRole("button", { name: "Pick for me" }));

    expect(nav.push).toHaveBeenCalledWith(
      "/pick?mood=tired&time=15&social=alone&budget=free",
    );

    const heading = screen.getByRole("heading", { level: 2 });
    const activity = activityFromTitle(heading.textContent);
    const card = within(region).getByRole("article");

    expect(region).toContainElement(heading);
    expect(activity.moods).toContain("tired");
    expect(activity.minutes).toBeLessThanOrEqual(15);
    expect(["alone", "either"]).toContain(activity.social);
    expect(activity.budget).toBe("free");
    expect(within(card).getByText(activity.description)).toBeInTheDocument();
    expect(
      within(card).getByText(`${activity.minutes} min`),
    ).toBeInTheDocument();
    expect(
      within(card).getByText(CATEGORY_LABELS[activity.category]),
    ).toBeInTheDocument();
    expect(screen.queryByText(RELAXED_NOTE)).not.toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Skip" }),
    ).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Save" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(
      within(card).getByRole("button", { name: "Change answers" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try another" }),
    ).not.toBeInTheDocument();
  });

  it("lists the answers beside the button as they are chosen", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);
    const answers = () =>
      ["Feeling", "Time", "People", "Budget"].map(
        (name) =>
          screen.getByText(name, { selector: "dt" }).nextElementSibling
            ?.textContent,
      );
    expect(answers()).toEqual(["Any", "Any", "Any", "Any"]);

    await user.click(screen.getByRole("radio", { name: "Tired" }));
    await user.click(screen.getByRole("radio", { name: "15 min" }));
    await user.click(screen.getByRole("radio", { name: "With people" }));
    expect(answers()).toEqual(["Tired", "15 min", "With people", "Any"]);
  });

  it("works with no answers selected", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    await user.click(screen.getByRole("button", { name: "Pick for me" }));

    expect(nav.push).toHaveBeenCalledWith("/pick");
    expect(activityFromTitle(shownTitle())).toBeDefined();
  });

  it("prefills the form and shows a result from a shared URL", async () => {
    nav.go("/pick?mood=lonely&time=15&social=with-people&budget=free");
    render(<PickScreen />);

    expect(
      await screen.findByRole("heading", { level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Lonely" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "15 min" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "With people" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Free" })).toBeChecked();

    const activity = activityFromTitle(shownTitle());
    expect(activity.moods).toContain("lonely");
    expect(activity.minutes).toBeLessThanOrEqual(15);
    expect(["with-people", "either"]).toContain(activity.social);
    expect(activity.budget).toBe("free");
    expect(screen.queryByText(RELAXED_NOTE)).not.toBeInTheDocument();
  });

  it("shows Any for an older shared link that uses social=either", async () => {
    nav.go("/pick?mood=tired&social=either");
    render(<PickScreen />);

    expect(
      await screen.findByRole("heading", { level: 2 }),
    ).toBeInTheDocument();
    const social = group("Alone or with people?");
    expect(within(social).getByRole("radio", { name: "Any" })).toBeChecked();
    expect(
      within(social).queryByRole("radio", { name: "Either" }),
    ).not.toBeInTheDocument();
  });

  it("ignores invalid URL params and keeps Any selected", () => {
    nav.go("/pick?mood=sleepy&time=10&social=aliens&budget=lots&unrelated=1");
    render(<PickScreen />);

    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    for (const name of [
      "How are you feeling?",
      "How much time do you have?",
      "Alone or with people?",
      "What is your budget?",
    ]) {
      const groupRadios = within(group(name)).getAllByRole("radio");
      expect(groupRadios[0]).toHaveAccessibleName("Any");
      expect(groupRadios[0]).toBeChecked();
      for (const radio of groupRadios.slice(1)) {
        expect(radio).not.toBeChecked();
      }
    }
  });

  it("shows the relaxed note when nothing matches exactly", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    await user.click(screen.getByRole("radio", { name: "Lonely" }));
    await user.click(screen.getByRole("radio", { name: "5 min" }));
    await user.click(screen.getByRole("radio", { name: "Alone" }));
    await user.click(screen.getByRole("button", { name: "Pick for me" }));

    expect(nav.push).toHaveBeenCalledWith(
      "/pick?mood=lonely&time=5&social=alone",
    );
    expect(screen.getByText(RELAXED_NOTE)).toBeInTheDocument();

    const activity = activityFromTitle(shownTitle());
    expect(activity.moods).toContain("lonely");
    expect(activity.category).toBe("connect");
  });

  it("changes the activity on Skip without repeating recent picks", async () => {
    const user = userEvent.setup();
    nav.go("/pick?mood=tired&time=15");
    render(<PickScreen />);

    await screen.findByRole("heading", { level: 2 });
    const shown = [shownTitle()];

    for (let i = 0; i < 5; i += 1) {
      await user.click(screen.getByRole("button", { name: "Skip" }));
      shown.push(shownTitle());
    }

    expect(new Set(shown).size).toBe(shown.length);
    for (const title of shown) {
      const activity = activityFromTitle(title);
      expect(activity.moods).toContain("tired");
      expect(activity.minutes).toBeLessThanOrEqual(15);
    }
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("hides the result and focuses the form on Change answers", async () => {
    const user = userEvent.setup();
    nav.go("/pick?mood=tired&time=15");
    render(<PickScreen />);

    await screen.findByRole("heading", { level: 2 });
    await user.click(screen.getByRole("button", { name: "Change answers" }));

    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Skip" }),
    ).not.toBeInTheDocument();

    const tired = screen.getByRole("radio", { name: "Tired" });
    expect(tired).toBeChecked();
    expect(tired).toHaveFocus();
  });

  it("follows URL changes such as the back button", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    await user.click(screen.getByRole("radio", { name: "Tired" }));
    await user.click(screen.getByRole("button", { name: "Pick for me" }));
    expect(screen.getByRole("radio", { name: "Tired" })).toBeChecked();

    act(() => {
      nav.go("/pick?mood=bored&time=60");
    });

    const activity = activityFromTitle(shownTitle());
    expect(activity.moods).toContain("bored");
    expect(activity.minutes).toBeLessThanOrEqual(60);
    expect(screen.getByRole("radio", { name: "Bored" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Tired" })).not.toBeChecked();
  });

  it("leaves Any out of the URL", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    await user.click(screen.getByRole("radio", { name: "Tired" }));
    await user.click(screen.getByRole("button", { name: "Pick for me" }));

    expect(nav.push).toHaveBeenCalledWith("/pick?mood=tired");
  });

  it("lets Any clear a chosen answer", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    await user.click(screen.getByRole("radio", { name: "Low cost" }));
    await user.click(screen.getByRole("radio", { name: "15 min" }));
    await user.click(
      within(group("What is your budget?")).getByRole("radio", { name: "Any" }),
    );

    expect(
      within(group("What is your budget?")).getByRole("radio", { name: "Any" }),
    ).toBeChecked();
    expect(
      within(group("What is your budget?")).getByRole("radio", {
        name: "Low cost",
      }),
    ).not.toBeChecked();

    await user.click(screen.getByRole("button", { name: "Pick for me" }));

    expect(nav.push).toHaveBeenCalledWith("/pick?time=15");
    const activity = activityFromTitle(shownTitle());
    expect(activity.minutes).toBeLessThanOrEqual(15);
  });

  it("gives every answer a check icon that shows while it is selected", () => {
    render(<PickScreen />);

    for (const radio of screen.getAllByRole("radio")) {
      // Shown with :checked in CSS; the browser tests check what is visible.
      expect(radio.closest("label")?.querySelector("[data-check]")).toHaveClass(
        "hidden",
        "group-has-checked:block",
      );
    }
  });

  it("keeps a chosen chip selected when it is tapped again", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    const free = screen.getByRole("radio", { name: "Free" });
    await user.click(free);
    expect(free).toBeChecked();

    await user.click(free);
    expect(free).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Pick for me" }));

    expect(nav.push).toHaveBeenCalledWith("/pick?budget=free");
  });

  it("accepts an activity, finishes it and shows another matching one", async () => {
    const user = userEvent.setup();
    nav.go("/pick?mood=tired&time=15");
    render(<PickScreen />);

    await screen.findByRole("heading", { level: 2 });
    const first = shownTitle();

    await user.click(screen.getByRole("button", { name: "Let's do it" }));

    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(document.querySelector("time")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "I did it" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Change answers" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "I did it" }));

    expect(
      screen.getByText("Nice! Your streak has started."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show me another" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show me another" }));

    const second = shownTitle();
    expect(second).not.toBe(first);

    const activity = activityFromTitle(second);
    expect(activity.moods).toContain("tired");
    expect(activity.minutes).toBeLessThanOrEqual(15);
    expect(screen.queryByText(/Nice!/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Change answers" }),
    ).toBeInTheDocument();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("moves focus to the result after Pick for me and Skip", async () => {
    const user = userEvent.setup();
    render(<PickScreen />);

    await user.click(screen.getByRole("radio", { name: "Tired" }));
    await user.click(screen.getByRole("button", { name: "Pick for me" }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
  });

  it("leaves focus alone when opened from a shared link", async () => {
    nav.go("/pick?mood=tired&time=15");
    render(<PickScreen />);

    await screen.findByRole("heading", { level: 2 });
    expect(document.body).toHaveFocus();
  });
});
