<script lang="ts">
	import type { Distro, DistroTier } from '$lib/types';
	import DistroGrid from '$lib/components/DistroGrid.svelte';
	import ChevronDownIcon from '$lib/components/icons/ChevronDownIcon.svelte';

	let {
		tier,
		title,
		index = 1,
		distros = [],
		visibleIds = null,
		onselect = (_distro: Distro) => {},
		open = true,
		ontoggle = () => {},
		eager = false,
	}: {
		tier: DistroTier;
		title: string;
		index?: number;
		distros?: Distro[];
		visibleIds?: Set<string> | null;
		onselect?: (distro: Distro) => void;
		open?: boolean;
		ontoggle?: () => void;
		/** Load this section's card logos at parse time (a first-screen section). */
		eager?: boolean;
	} = $props();

	// Two-digit section number, e.g. `01`, used as an editorial index.
	let sectionNumber = $derived(String(index).padStart(2, '0'));

	// `distros` is the full, unfiltered tier list (kept mounted so icons never
	// reload). Only the count / section visibility respond to the filters.
	let visibleCount = $derived(
		visibleIds ? distros.filter(d => visibleIds.has(d.id)).length : distros.length
	);
</script>

<section class="tier tier--{tier}" hidden={visibleCount === 0}>
	<h2 class="tier-heading">
		<button
			type="button"
			class="disclosure-toggle tier-header"
			onclick={ontoggle}
			aria-expanded={open}
		>
			<span class="tier-index mono-label">{sectionNumber}</span>
			<span class="tier-sep mono-label" aria-hidden="true">/</span>
			<span class="tier-title">{title}</span>
			<span class="tier-count mono-label">{visibleCount}</span>
			<ChevronDownIcon size={18} strokeWidth={1.75} class="chevron{open ? ' open' : ''}" />
		</button>
	</h2>

	<!-- Kept mounted (only hidden) so the card images stay loaded and don't
	     re-fetch/re-flash every time the section is expanded or re-shown. -->
	<div class="collapse" class:collapsed={!open}>
		<div class="collapse__clip tier-clip">
			<DistroGrid {distros} {visibleIds} {onselect} {eager} />
		</div>
	</div>
</section>

<style>
	.tier[hidden] {
		display: none;
	}

	/* Skip rendering off-screen tiers; contain-intrinsic-size reserves space
	   to avoid scroll jank when they enter the viewport.

	   `content-visibility` implies paint containment, which clips descendants
	   to the padding box — the content box is exactly the grid's width, so the
	   last column's ❤️ pill (`.reactions` hangs 10px past its card) got sliced
	   off at the content edge. The 16px right bleed matches the clip margin
	   below so the overhang paints again; the negative margin cancels the
	   padding, so the header rule, cards and column positions are byte-for-byte
	   where they were. */
	.tier {
		content-visibility: auto;
		contain-intrinsic-size: auto 400px;
		margin-right: -16px;
		padding-right: 16px;
	}

	.tier:not(:last-child) {
		margin-bottom: var(--space-xl);
	}

	/* The shared `.collapse__clip` clips the panel's overhanging badges at the
	   panel edge; this margin re-admits the 16px that `.tier` bleeds past it. */
	.tier-clip {
		overflow-clip-margin: 16px;
	}

	.tier-heading {
		margin: 0;
		font-size: inherit;
	}

	/* Header geometry, chevron and hover/focus live in the shared
	   `.disclosure-toggle` block (app.css); only the section type scale is
	   local. */
	.tier-header {
		font-size: var(--text-xl);
	}

	.tier-index {
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.tier-sep {
		color: var(--color-text-muted);
	}

	.tier-title {
		font-size: inherit;
		line-height: var(--line-height-tight);
	}

	.tier-count {
		font-size: var(--text-sm);
		color: var(--color-text-muted);
		/* Sit the count off the title instead of hugging it (the flex gap
		   alone leaves it cramped). */
		margin-left: var(--space-sm);
	}

	@media (max-width: 640px) {
		.tier-header {
			font-size: var(--text-lg);
		}
	}
</style>