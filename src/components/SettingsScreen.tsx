"use client";

import { useId, type ReactNode } from "react";

import { DataControls } from "@/components/DataControls";
import { SettingsDone } from "@/components/SettingsDone";
import { Segment, segmentBarClasses } from "@/components/games/Segment";
import { ToggleBox } from "@/components/games/ToggleBox";
import {
  mainProps,
  pageTitleClasses,
  secondaryButtonClasses,
} from "@/components/ui";
import { useSettings } from "@/hooks/useSettings";
import { THEMES, type Theme } from "@/types/settings";

const SOURCE_URL = "https://github.com/nelie250/unbored";

const THEME_LABELS: Record<Theme, string> = {
  light: "Light",
  dark: "Dark",
  device: "Match my device",
};

const linkClasses =
  "inline-flex min-h-11 w-fit items-center rounded-lg text-base font-semibold text-accent-ink underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none";

export function SettingsScreen() {
  const { settings, change } = useSettings();
  const themeId = useId();
  const soundHintId = useId();

  return (
    // Compact on phones, so that every setting is on the screen at once.
    <main
      {...mainProps}
      className="page-enter mx-auto flex w-full max-w-2xl flex-1 scroll-mt-20 flex-col gap-4 px-4 py-4 outline-none sm:gap-8 sm:px-6 sm:py-12"
    >
      <h1 className={pageTitleClasses}>Settings</h1>
      <SettingsDone />

      <SettingsSection title="Theme" titleId={themeId}>
        <div
          role="group"
          aria-labelledby={themeId}
          className={`${segmentBarClasses} p-1`}
        >
          {THEMES.map((theme) => (
            <Segment
              key={theme}
              pressed={theme === settings.theme}
              onPress={() => change({ theme })}
            >
              {THEME_LABELS[theme]}
            </Segment>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection title="Sound">
        <button
          type="button"
          aria-pressed={settings.unwindSound}
          aria-describedby={soundHintId}
          onClick={() => change({ unwindSound: !settings.unwindSound })}
          className={`${secondaryButtonClasses} w-fit`}
        >
          <ToggleBox on={settings.unwindSound} />
          Play sound on Unwind
        </button>
        <p id={soundHintId} className="text-sm text-muted">
          You can still turn it on or off there. Games have no sound.
        </p>
      </SettingsSection>

      <SettingsSection title="Your data">
        <DataControls />
      </SettingsSection>

      <SettingsSection title="About">
        <p className="text-base text-ink">
          <span className="whitespace-nowrap">
            Version {process.env.APP_VERSION ?? "dev"}
          </span>
          . Everything stays on this device.
        </p>
        <a href={SOURCE_URL} className={linkClasses}>
          See the source code on GitHub
        </a>
      </SettingsSection>
    </main>
  );
}

interface SettingsSectionProps {
  title: string;
  titleId?: string;
  children: ReactNode;
}

function SettingsSection({ title, titleId, children }: SettingsSectionProps) {
  return (
    <section className="flex flex-col gap-2 border-t border-line pt-3 sm:gap-3 sm:pt-6">
      <h2 id={titleId} className="text-lg font-bold tracking-tight text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}
