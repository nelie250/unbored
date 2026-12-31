import type { ReactNode } from "react";

/** A card from `sm` up; on phones its parts belong to the section around it. */
export const settingsCardClasses =
  "sm:flex sm:flex-col sm:rounded-[20px] sm:border-[2.5px] sm:border-outline sm:bg-surface sm:shadow-card sm:px-5 sm:py-4";

/** On phones the groups are only divided by lines. */
export const settingsGroupClasses =
  "flex flex-col gap-2 border-t border-line pt-3";

export const settingsTitleClasses =
  "text-lg font-extrabold tracking-tight text-ink sm:pb-2";

interface SettingsSectionProps {
  title: string;
  /** On phones, where a group of one setting is called after that. */
  phoneTitle?: string;
  children: ReactNode;
}

export function SettingsSection({
  title,
  phoneTitle = title,
  children,
}: SettingsSectionProps) {
  return (
    <section
      className={`${settingsGroupClasses} sm:gap-0 ${settingsCardClasses}`}
    >
      <h2 className={settingsTitleClasses}>
        {phoneTitle === title ? (
          title
        ) : (
          <>
            <span className="sm:hidden">{phoneTitle}</span>
            <span className="hidden sm:inline">{title}</span>
          </>
        )}
      </h2>
      {children}
    </section>
  );
}

interface SettingsRowProps {
  title: string;
  titleId?: string;
  description: string;
  descriptionId?: string;
  /** Phones only have room for what cannot be missed. */
  showsDescriptionOnPhones?: boolean;
  /** The control. */
  children: ReactNode;
}

/**
 * From `sm` up: a title and a description, with the control at the end. On
 * phones only the control, as the group's title is right above it.
 */
export function SettingsRow({
  title,
  titleId,
  description,
  descriptionId,
  showsDescriptionOnPhones = false,
  children,
}: SettingsRowProps) {
  return (
    <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-6 sm:gap-y-0">
      <p
        id={titleId}
        className="hidden text-base font-semibold text-ink sm:block sm:self-end"
      >
        {title}
      </p>
      <div className="flex flex-col sm:col-start-2 sm:row-span-2 sm:row-start-1">
        {children}
      </div>
      <p
        id={descriptionId}
        className={`text-sm text-muted sm:block sm:self-start sm:text-base ${showsDescriptionOnPhones ? "" : "hidden"}`}
      >
        {description}
      </p>
    </div>
  );
}
