import { useState, type ComponentProps } from "react";
import { ColorPicker as Picker, parseColor } from "@ark-ui/react/color-picker";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./input-group";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface ColorPickerProps extends Pick<
  ComponentProps<"input">,
  "id" | "ref" | "disabled" | "onBlur" | "aria-describedby"
> {
  label: string;
  value: string;
  fallback: string;
  onValueChange: (hex: string) => void;
  invalid?: boolean;
  allowAlpha?: boolean;
}

export function ColorPicker({
  label,
  value,
  fallback,
  onValueChange,
  disabled,
  invalid,
  allowAlpha = true,
  ...inputProps
}: ColorPickerProps) {
  const valid = allowAlpha ? /^#[0-9a-f]{6}([0-9a-f]{2})?$/i : /^#[0-9a-f]{6}$/i;
  const hex = valid.test(value) ? value : fallback;
  const channels = allowAlpha ? (["hue", "alpha"] as const) : (["hue"] as const);
  // Retain hue when dragging through gray or black, where hex loses it.
  const [selection, setSelection] = useState(() =>
    parseColor(hex).toFormat("hsba"),
  );
  const color =
    selection.toString("hexa") ===
    (hex.length === 7 ? hex + "FF" : hex).toUpperCase()
      ? selection
      : parseColor(hex).toFormat("hsba");

  return (
    <Picker.Root
      inline
      format="hsba"
      className="w-full max-w-64"
      disabled={disabled}
      invalid={invalid}
      value={color}
      onValueChange={({ value }) => {
        setSelection(value);
        onValueChange(
          value.toString(value.getChannelValue("alpha") === 1 ? "hex" : "hexa"),
        );
      }}
    >
      <Picker.Control asChild>
        <InputGroup>
          <InputGroupAddon>
            <Popover>
              <PopoverTrigger
                type="button"
                aria-label={`Choose ${label.toLowerCase()}`}
                disabled={disabled}
                className="grid size-7 cursor-pointer place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="relative size-6 overflow-hidden rounded-md shadow-xs">
                  <Picker.TransparencyGrid />
                  <Picker.ValueSwatch className="size-full rounded-md border border-picker-swatch/15" />
                </span>
              </PopoverTrigger>
              <PopoverContent
                aria-label={label}
                align="start"
                collisionPadding={8}
                className="flex w-64 flex-col gap-3 rounded-xl p-3"
              >
                <Picker.Area className="relative h-36 w-full rounded-lg">
                  <Picker.AreaBackground className="absolute! inset-0 rounded-[inherit]" />
                  <Picker.AreaThumb className="size-4 rounded-full border-2 border-picker-thumb shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                </Picker.Area>
                <div className="flex flex-col gap-1">
                  {channels.map((channel) => (
                    <Picker.ChannelSlider
                      key={channel}
                      channel={channel}
                      className="relative cursor-pointer touch-none py-1"
                    >
                      <div className="relative h-3 w-full">
                        {channel === "alpha" && (
                          <Picker.TransparencyGrid className="rounded-full" />
                        )}
                        <Picker.ChannelSliderTrack className="size-full rounded-full">
                          <Picker.ChannelSliderThumb className="size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-picker-thumb shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                        </Picker.ChannelSliderTrack>
                      </div>
                    </Picker.ChannelSlider>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </InputGroupAddon>
          {allowAlpha ? (
            <>
              <Picker.ChannelInput channel="hex" asChild>
                <InputGroupInput
                  {...inputProps}
                  aria-label={label}
                  aria-invalid={invalid}
                  className="font-mono uppercase"
                />
              </Picker.ChannelInput>
              <InputGroupAddon align="inline-end" className="cursor-default text-sm tabular-nums">
                {Math.round(color.getChannelValue("alpha") * 100)}%
              </InputGroupAddon>
            </>
          ) : (
            <InputGroupInput
              {...inputProps}
              value={value}
              onChange={(event) => onValueChange(event.target.value)}
              disabled={disabled}
              spellCheck={false}
              aria-label={label}
              aria-invalid={invalid}
              className="font-mono uppercase"
            />
          )}
        </InputGroup>
      </Picker.Control>
    </Picker.Root>
  );
}
