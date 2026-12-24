"use client";

import { useFlexsearchStatic } from "fumadocs-core/search/client/flexsearch-static";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from "fumadocs-ui/components/dialog/search";

export function StaticSearchDialog(props: SharedProps) {
  const { search, onSearchChange, isLoading, data } = useFlexsearchStatic({ from: "/api/search" });

  return (
    <SearchDialog search={search} onSearchChange={onSearchChange} isLoading={isLoading} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList items={data?.items ?? null} />
      </SearchDialogContent>
    </SearchDialog>
  );
}
