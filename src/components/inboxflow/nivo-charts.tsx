import { ResponsiveCirclePacking } from "@nivo/circle-packing";
import { ResponsiveTreeMap } from "@nivo/treemap";
import { useReducedMotion } from "motion/react";

import { categoryColorVar, chartCategories, type ChartCategory } from "@/components/inboxflow/category-colors";
import { useCssColors } from "@/hooks/use-css-colors";
import type { StorageNode } from "@/lib/insights-logic";
import { formatSize } from "@/lib/smart-inbox";

const colorNames = [...chartCategories.map((category) => categoryColorVar[category]), "--chart-ink"];

function useCategoryColors() {
  const colors = useCssColors(colorNames);
  const ink = colors[chartCategories.length] ?? "currentColor";
  const of = (category: ChartCategory | undefined) => (category ? (colors[chartCategories.indexOf(category)] ?? "transparent") : "transparent");
  return { ink, of };
}

function TooltipBox({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lift">
      <p className="text-sm font-medium">{title}</p>
      {lines.map((line) => (
        <p key={line} className="text-muted-foreground">{line}</p>
      ))}
    </div>
  );
}

export interface BubbleDatum {
  id: string;
  label: string;
  category?: ChartCategory;
  value?: number;
  unread?: number;
  storageKb?: number;
  children?: BubbleDatum[];
}

export function BubbleMap({ data, onSelect }: { data: BubbleDatum[]; onSelect: (category: ChartCategory) => void }) {
  const { ink, of } = useCategoryColors();
  const reduce = useReducedMotion();
  const total = data.reduce((sum, item) => sum + (item.value ?? 0), 0);
  return (
    <ResponsiveCirclePacking<BubbleDatum>
      data={{ id: "all", label: "All", children: data }}
      id="id"
      value="value"
      leavesOnly
      padding={6}
      margin={{ top: 4, right: 4, bottom: 4, left: 4 }}
      colors={(node) => of(node.data.category)}
      borderWidth={0}
      enableLabels
      label={(node) => node.data.label}
      labelsSkipRadius={34}
      labelTextColor={ink}
      animate={!reduce}
      motionConfig="gentle"
      onClick={(node) => node.data.category && onSelect(node.data.category)}
      tooltip={({ data: item, value }) => (
        <TooltipBox
          title={item.label}
          lines={[
            `${value} emails (${total === 0 ? 0 : Math.round((value / total) * 100)}% of the inbox)`,
            `${item.unread ?? 0} unread`,
            `${formatSize(item.storageKb ?? 0)} of storage`,
          ]}
        />
      )}
      theme={{ labels: { text: { fontSize: 12, fontWeight: 600, fontFamily: "var(--font-sans)" } } }}
    />
  );
}

interface TreeDatum extends StorageNode {
  children?: TreeDatum[];
}

export function StorageTreemap({ data, onSelect }: { data: StorageNode[]; onSelect: (node: StorageNode) => void }) {
  const { ink, of } = useCategoryColors();
  const reduce = useReducedMotion();
  const root: TreeDatum = { id: "all", label: "All storage", category: "low", emails: 0, attachmentKb: 0, children: data };
  return (
    <ResponsiveTreeMap<TreeDatum>
      data={root}
      identity="id"
      value="value"
      tile="squarify"
      leavesOnly={false}
      innerPadding={3}
      outerPadding={3}
      margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      colors={(node) => (node.id === "all" ? "transparent" : of(node.data.category))}
      nodeOpacity={1}
      borderWidth={0}
      label={(node) => node.data.label}
      labelSkipSize={54}
      labelTextColor={ink}
      orientLabel={false}
      enableParentLabel
      parentLabel={(node) => (node.id === "all" ? "" : node.data.label)}
      parentLabelSize={18}
      parentLabelTextColor={ink}
      animate={!reduce}
      motionConfig="gentle"
      onClick={(node) => node.id !== "all" && onSelect(node.data)}
      tooltip={({ node }) =>
        node.id === "all" ? null : (
          <TooltipBox
            title={node.data.label}
            lines={[
              `${formatSize(node.value)} in ${node.data.emails} ${node.data.emails === 1 ? "email" : "emails"}`,
              `${formatSize(node.data.attachmentKb)} of that is attachments`,
            ]}
          />
        )
      }
      theme={{ labels: { text: { fontSize: 11, fontWeight: 600, fontFamily: "var(--font-sans)" } } }}
    />
  );
}
