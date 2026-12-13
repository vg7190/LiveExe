'use client';

import { AlertCircle } from 'lucide-react';
import {
  formatDateRangeLabel,
  getMatchingPresetId,
  parseYmdToUtcMs,
} from '@/lib/dates';
import { formatDailyRate, formatInr } from '@/lib/format';
import { computeMultiDayTotal } from '@/lib/pricing';
import type {
  CatalogEstimate,
  DatePresetId,
  DateValidationResult,
} from '@/types/booking';

const DATE_PRESETS: Array<{ id: DatePresetId; label: string }> = [
  { id: 'today', label: 'Today (1 day)' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: '3days', label: '3 Days' },
  { id: '7days', label: '7 Days' },
];

export interface DateStepProps {
  estimate: CatalogEstimate;
  startDate: string;
  endDate: string;
  todayIst: string;
  maxDateIst: string;
  validation: DateValidationResult;
  onPresetSelect: (preset: DatePresetId) => void;
  onStartDateChange: (nextStartDate: string) => void;
  onEndDateChange: (nextEndDate: string) => void;
  onBack: () => void;
}

export function DateStep({
  estimate,
  startDate,
  endDate,
  todayIst,
  maxDateIst,
  validation,
  onPresetSelect,
  onStartDateChange,
  onEndDateChange,
  onBack,
}: DateStepProps) {
  const itemLabel = estimate.selectedItemCount === 1 ? 'item' : 'items';
  const unitLabel = estimate.totalUnits === 1 ? 'unit' : 'units';
  const activePreset = getMatchingPresetId(startDate, endDate, todayIst);

  const endMinDate =
    parseYmdToUtcMs(startDate) !== null &&
    startDate >= todayIst &&
    startDate <= maxDateIst
      ? startDate
      : todayIst;

  let startInvalid = false;
  let endInvalid = false;
  if (!validation.valid) {
    switch (validation.code) {
      case 'START_IN_PAST':
        startInvalid = true;
        break;
      case 'END_BEFORE_START':
      case 'EXCEEDS_MAX_DAYS':
        endInvalid = true;
        break;
      case 'OUTSIDE_ONE_YEAR':
        startInvalid = startDate > maxDateIst;
        endInvalid = endDate > maxDateIst;
        break;
      case 'INVALID_FORMAT':
        startInvalid = parseYmdToUtcMs(startDate) === null;
        endInvalid = parseYmdToUtcMs(endDate) === null;
        break;
      case 'MISSING_DATES':
        break;
    }
  }

  const baseInputClass =
    'block w-full max-w-full min-w-0 min-h-11 box-border appearance-none rounded-xl border bg-white px-3 py-2 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2';
  const validInputBorderClass =
    'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20';
  const errorInputBorderClass =
    'border-red-600 focus:border-red-600 focus:ring-red-600/20';

  return (
    <section aria-labelledby="date-step-heading" className="space-y-6">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-normal text-slate-600">
            {estimate.selectedItemCount} {itemLabel} · {estimate.totalUnits}{' '}
            {unitLabel}
          </p>
          <p className="text-sm font-semibold text-slate-900 tabular-nums">
            {formatDailyRate(estimate.dailyTotal)}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:bg-slate-100"
        >
          Change
        </button>
      </div>

      <div className="space-y-4">
        <h2
          id="date-step-heading"
          className="text-lg font-semibold text-slate-900"
        >
          Select Rental Dates
        </h2>

        <div
          className="grid grid-cols-2 gap-2"
          role="group"
          aria-label="Quick rental date presets"
        >
          {DATE_PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onPresetSelect(preset.id)}
                className={`min-h-11 w-full rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <div className="w-full min-w-0">
            <label
              htmlFor="rental-start-date"
              className="mb-1.5 block text-sm font-normal text-slate-700"
            >
              Start Date
            </label>
            <input
              id="rental-start-date"
              type="date"
              min={todayIst}
              max={maxDateIst}
              value={startDate}
              aria-invalid={startInvalid ? 'true' : undefined}
              aria-describedby={
                !validation.valid ? 'date-validation-message' : undefined
              }
              onChange={(event) => onStartDateChange(event.target.value)}
              className={`${baseInputClass} ${
                startInvalid ? errorInputBorderClass : validInputBorderClass
              }`}
            />
          </div>

          <div className="w-full min-w-0">
            <label
              htmlFor="rental-end-date"
              className="mb-1.5 block text-sm font-normal text-slate-700"
            >
              End Date
            </label>
            <input
              id="rental-end-date"
              type="date"
              min={endMinDate}
              max={maxDateIst}
              value={endDate}
              aria-invalid={endInvalid ? 'true' : undefined}
              aria-describedby={
                !validation.valid ? 'date-validation-message' : undefined
              }
              onChange={(event) => onEndDateChange(event.target.value)}
              className={`${baseInputClass} ${
                endInvalid ? errorInputBorderClass : validInputBorderClass
              }`}
            />
          </div>
        </div>
      </div>

      {validation.valid ? (
        <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
          <p className="text-sm font-semibold text-slate-900 tabular-nums">
            {formatDateRangeLabel(validation.startDate, validation.endDate)}
          </p>
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-slate-700">
            <span className="font-normal tabular-nums">
              {formatDailyRate(estimate.dailyTotal)} × {validation.days}{' '}
              {validation.days === 1 ? 'day' : 'days'}
            </span>
            <span className="text-lg font-semibold text-blue-700 tabular-nums">
              ={' '}
              {formatInr(
                computeMultiDayTotal(estimate.dailyTotal, validation.days),
              )}
            </span>
          </div>
        </div>
      ) : validation.code === 'MISSING_DATES' ? (
        <div
          id="date-validation-message"
          role="status"
          className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-normal text-slate-600"
        >
          {validation.message}
        </div>
      ) : (
        <div
          id="date-validation-message"
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800"
        >
          <AlertCircle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{validation.message}</span>
        </div>
      )}
    </section>
  );
}
