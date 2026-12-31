"use client";

import { useId } from "react";

import { DataControls } from "@/components/DataControls";
import { CheckIcon, DeviceIcon, MoonIcon, SunIcon } from "@/components/Icons";
import { SettingsDone } from "@/components/SettingsDone";
import { SettingsRow, SettingsSection } from "@/components/SettingsSection";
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
  device: "Auto",
};

const THEME_ICONS = { light: SunIcon, dark: MoonIcon, device: DeviceIcon };

const linkClasses =
  "inline-flex min-h-11 w-fit items-center rounded-lg text-base font-semibold text-accent-ink underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none";

export function SettingsScreen() {
  const { settings, change } = useSettings();
  const themeId = useId();
  const soundHintId = useId();

  return (
    // On phones a compact list, so that every setting is on the screen at once.
    // From `sm` up each group is a card, with a control at the end of each row.
    <main
      {...mainProps}
      className="page-enter mx-auto flex w-full max-w-2xl flex-1 scroll-mt-20 flex-col gap-4 px-4 pt-3 pb-4 outline-none sm:max-w-180 sm:gap-5 sm:px-6 sm:pt-6 sm:pb-12"
    >
      {/* A little smaller on phones, where every setting has to fit. */}
      <h1 className={`${pageTitleClasses} max-sm:text-4xl`}>Settings</h1>
      <SettingsDone />

      <SettingsSection title="Appearance" phoneTitle="Theme">
        <SettingsRow
          title="Theme"
          titleId={themeId}
          description="Auto follows your device."
          showsDescriptionOnPhones
        >
          <div
            role="group"
            aria-labelledby={themeId}
            className={`${segmentBarClasses} p-1 sm:w-84 sm:rounded-xl`}
          >
            {THEMES.map((theme) => {
              const Icon = THEME_ICONS[theme];
              return (
                <Segment
                  key={theme}
                  size="compact"
                  pressed={theme === settings.theme}
                  onPress={() => change({ theme })}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {THEME_LABELS[theme]}
                </Segment>
              );
            })}
          </div>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Sound">
        <SettingsRow
          title="Play sound on Unwind"
          description="Games have no sound."
          descriptionId={soundHintId}
          showsDescriptionOnPhones
        >
          <button
            type="button"
            role="switch"
            aria-checked={settings.unwindSound}
            aria-label="Play sound on Unwind"
            aria-describedby={soundHintId}
            onClick={() => change({ unwindSound: !settings.unwindSound })}
            className={`${secondaryButtonClasses} ${switchClasses} w-fit`}
          >
            <span className="contents sm:hidden">
              <ToggleBox on={settings.unwindSound} />
              Play sound on Unwind
            </span>
            <SwitchTrack on={settings.unwindSound} />
          </button>
        </SettingsRow>
      </SettingsSection>

      <DataControls />

      <SettingsSection title="About">
        <p className="text-base text-ink sm:pb-2">
          <span className="whitespace-nowrap sm:block sm:font-semibold">
            Version {process.env.APP_VERSION ?? "dev"}
          </span>
          <span className="sm:hidden">. </span>
          <span className="sm:text-muted">
            Everything stays on this device.
          </span>
        </p>
        <div className="flex items-center justify-between gap-6 sm:border-t sm:border-line sm:pt-2">
          <p className="text-base text-ink sm:font-semibold">Source code</p>
          <a
            href={SOURCE_URL}
            aria-label="See the source code on GitHub"
            className={linkClasses}
          >
            GitHub
          </a>
        </div>
      </SettingsSection>
    </main>
  );
}

/** From `sm` up the button is only the switch itself, without a pill. */
const switchClasses =
  "sm:min-h-11 sm:rounded-full sm:border-0! sm:bg-transparent sm:p-0 sm:shadow-none lg:rounded-full! lg:p-0! sm:hover:translate-y-0 sm:hover:bg-transparent";

/** On or off shows in the thumb's place and its check, not only in the fill. */
function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`hidden h-8 w-14 items-center rounded-full border-[2.5px] border-edge p-0.5 sm:flex ${
        on ? "bg-action" : "bg-chip"
      }`}
    >
      <span
        className={`flex h-5.5 w-5.5 items-center justify-center rounded-full transition-transform duration-150 motion-reduce:transition-none ${
          on ? "translate-x-6 bg-on-action text-action" : "bg-muted"
        }`}
      >
        {on ? <CheckIcon strokeWidth={4} className="h-3 w-3" /> : null}
      </span>
    </span>
  );
}
