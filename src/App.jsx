import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Brain,
  CheckSquare,
  ClipboardList,
  Sparkles,
  Trash2,
  TriangleAlert,
} from "lucide-react";

const emptyCategories = {
  today: [],
  later: [],
  ignore: [],
};

function splitBrainDump(text) {
  return text
    .split(/[\n.!?;]+|,\s+(?=\w)/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function categorizeThought(thought) {
  const lowerThought = thought.toLowerCase();

  const ignoreWords = [
    "worry",
    "scared",
    "afraid",
    "anxious",
    "what if",
    "what about",
    "overthinking",
    "embarrassing",
    "guilty",
    "regret",
    "maybe someday",
    "probably fine",
  ];

  const laterWords = [
    "later",
    "someday",
    "eventually",
    "delegate",
    "ask",
    "waiting",
    "postpone",
    "next week",
    "next month",
    "research",
    "learn",
    "plan",
    "idea",
    "could",
    "should",
    "repaint",
    "organize closet",
  ];

  const todayWords = [
    "today",
    "urgent",
    "email",
    "call",
    "pay",
    "book",
    "schedule",
    "send",
    "submit",
    "finish",
    "clean",
    "buy",
    "pick up",
    "due",
    "appointment",
    "deadline",
    "laundry",
    "dishes",
  ];

  if (ignoreWords.some((word) => lowerThought.includes(word))) {
    return "ignore";
  }

  if (laterWords.some((word) => lowerThought.includes(word))) {
    return "later";
  }

  if (todayWords.some((word) => lowerThought.includes(word))) {
    return "today";
  }

  return "later";
}

function CategoryColumn({ title, items, emptyMessage, icon: Icon, colorClasses }) {
  return (
    <div
      className={`overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm ${colorClasses.border}`}
    >
      <div className={`h-1.5 ${colorClasses.bar}`} />
      <div className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className={`flex items-center gap-2 text-lg font-bold ${colorClasses.text}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
          {title}
        </h2>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${colorClasses.badge}`}>
          {items.length}
        </span>
      </div>
      <div className={`mt-4 min-h-40 rounded-md border border-dashed p-3 ${colorClasses.body}`}>
        {items.length === 0 ? (
          <p className="text-sm text-slate-400">{emptyMessage}</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item, index) => (
              <li
                key={`${item}-${index}`}
                className="rounded-md border border-slate-200 bg-white p-3 text-sm shadow-sm"
              >
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
      </div>
    </div>
  );
}

function App() {
  const [brainDump, setBrainDump] = useState("");
  const [categories, setCategories] = useState(emptyCategories);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function categorizeWithRules(thoughts) {
    const nextCategories = {
      today: [],
      later: [],
      ignore: [],
    };

    thoughts.forEach((thought) => {
      const category = categorizeThought(thought);
      nextCategories[category].push(thought);
    });

    return nextCategories;
  }

  async function handleCategorize() {
    const thoughts = splitBrainDump(brainDump);

    if (thoughts.length === 0) {
      setCategories(emptyCategories);
      setMessage("Type a few thoughts first, then I can sort them.");
      return;
    }

    setIsLoading(true);
    setMessage("Asking AI to sort your thoughts...");

    try {
      const response = await fetch("/api/categorize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ brainDump }),
      });

      if (!response.ok) {
        throw new Error("AI route unavailable");
      }

      const aiCategories = await response.json();

      setCategories({
        today: aiCategories.today || [],
        later: aiCategories.later || [],
        ignore: aiCategories.ignore || [],
      });
      setMessage(`AI sorted ${thoughts.length} thought${thoughts.length === 1 ? "" : "s"}.`);
    } catch (error) {
      setCategories(categorizeWithRules(thoughts));
      setMessage("AI is not connected yet, so I used the built-in sorter for now.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleClear() {
    setBrainDump("");
    setCategories(emptyCategories);
    setMessage("");
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-8 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-7 text-center">
          <h1 className="flex items-center justify-center gap-3 text-3xl font-bold tracking-tight text-slate-800 md:text-4xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-100 text-pink-500 ring-2 ring-pink-200">
              <Brain className="h-7 w-7" aria-hidden="true" />
            </span>
            Brain Clutter Organizer
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-slate-500 md:text-lg">
            Type your chaotic thoughts below and let the app sort them out.
          </p>
        </header>

        <section className="mb-8">
          <textarea
            id="brain-dump"
            value={brainDump}
            onChange={(event) => setBrainDump(event.target.value)}
            className="h-48 w-full resize-none rounded-xl border border-slate-300 bg-white p-5 text-base leading-7 text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            placeholder="E.g. I need to call the dentist, finish the report, maybe learn Spanish someday, reply to Mike, stop worrying about the economy..."
          />

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleCategorize}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-7 py-3 font-semibold text-white shadow-sm transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-400"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {isLoading ? "Organizing..." : "Organize My Brain"}
            </button>
            <button
              onClick={handleClear}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear
            </button>
            {message && <p className="text-sm font-medium text-slate-500">{message}</p>}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <CategoryColumn
            title="Do Today"
            items={categories.today}
            emptyMessage="Important or time-sensitive tasks will appear here."
            icon={CheckSquare}
            colorClasses={{
              bar: "bg-green-500",
              border: "border-t-green-500",
              text: "text-green-700",
              badge: "bg-green-100 text-green-700",
              body: "border-green-200 bg-green-50",
            }}
          />
          <CategoryColumn
            title="Delegate/Postpone"
            items={categories.later}
            emptyMessage="Lower-priority tasks and someday ideas will appear here."
            icon={ClipboardList}
            colorClasses={{
              bar: "bg-amber-400",
              border: "border-t-amber-400",
              text: "text-amber-700",
              badge: "bg-amber-100 text-amber-700",
              body: "border-amber-200 bg-amber-50",
            }}
          />
          <CategoryColumn
            title="Don't Worry About It"
            items={categories.ignore}
            emptyMessage="Loose worries and low-control thoughts will appear here."
            icon={TriangleAlert}
            colorClasses={{
              bar: "bg-fuchsia-500",
              border: "border-t-fuchsia-500",
              text: "text-fuchsia-700",
              badge: "bg-fuchsia-100 text-fuchsia-700",
              body: "border-fuchsia-200 bg-fuchsia-50",
            }}
          />
        </section>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
