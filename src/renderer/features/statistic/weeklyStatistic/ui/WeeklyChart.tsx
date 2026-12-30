import { useTheme } from "@/shared/model/theme";
import { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { formatMinutes } from "@/shared/lib/utils/formatMinutes";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

export interface WeeklyChartProps {
  labels: string[];
  hours: number[];
  barColor?: string;
}

export function WeeklyChart({ labels, hours, barColor }: WeeklyChartProps) {
  const { chart } = useTheme();
  const bar = barColor ?? chart.line;

  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          data: hours,
          backgroundColor: bar,
          hoverBackgroundColor: bar,
          borderRadius: 4,
          borderSkipped: false,
          barPercentage: 0.65,
          categoryPercentage: 0.9,
          maxBarThickness: 44,
        },
      ],
    }),
    [labels, hours, bar],
  );

  const options = useMemo<ChartOptions<"bar">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 200 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: chart.tooltipBg,
          titleColor: chart.tooltipTitle,
          bodyColor: chart.tooltipTitle,
          displayColors: false,
          callbacks: {
            title: () => "",
            label: (ctx) =>
              formatMinutes(Math.round((ctx.parsed.y ?? 0) * 60)),
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: chart.tick, font: { size: 12 } },
        },
        y: {
          min: 0,
          grid: { display: true, color: chart.grid },
          border: { display: false },
          ticks: {
            stepSize: 2,
            color: chart.tick,
            font: { size: 12 },
            callback: (value) => `${value}h`,
          },
        },
      },
    }),
    [chart],
  );

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col rounded-xl p-1 sm:p-2">
      <div className="relative min-h-[205px] w-full flex-1">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}
