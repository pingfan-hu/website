#!/usr/bin/env Rscript
# glyphs.R: adds Tabler outline icons to the `$glyphs` map in resources/styles/styles.scss, each as `<span class="glyph glyph-NAME">` draws it. A name already in the map is left alone.
#
#   Rscript resources/scripts/glyphs.R bulb alert-triangle list-numbers
#   Rscript resources/scripts/glyphs.R --list
#
# Names are Tabler's outline set (tabler.io/icons), pinned to one version, at Tabler's own stroke of 2, which the post components and the recipe and cocktail pages draw at. A mark Tabler lacks (a brand, a drawing of the site's own) goes into the map by hand.

TABLER <- "3.31.0"
sheet <- "resources/styles/styles.scss"
args <- commandArgs(trailingOnly = TRUE)

lines <- readLines(sheet, warn = FALSE)
from <- grep("^\\$glyphs: \\($", lines)
to <- from + which(lines[(from + 1):length(lines)] == ");")[1]
if (length(from) != 1 || is.na(to)) stop("glyphs.R: no `$glyphs: (` map in ", sheet, call. = FALSE)
have <- sub('^  "([^"]+)":.*', "\\1", grep('^  "[^"]+":', lines[from:to], value = TRUE))
if (identical(args, "--list")) { cat(sort(have), sep = "\n"); quit(status = 0) }

fetch <- function(n) {
  url <- sprintf("https://cdn.jsdelivr.net/npm/@tabler/icons@%s/icons/outline/%s.svg", TABLER, n)
  svg <- tryCatch(paste(readLines(url, warn = FALSE), collapse = " "), error = function(e) NA)
  if (is.na(svg)) return(NA)
  body <- sub(".*?>(.*)</svg>.*", "\\1", svg, perl = TRUE)
  body <- gsub('<path stroke="none" d="M0 0h24v24H0z" fill="none"\\s*/>', "", body)
  body <- gsub("\\s*/>", "/>", gsub("\\s+", " ", trimws(body)))
  paste0("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' ",
         "stroke-linecap='round' stroke-linejoin='round'>", gsub('"', "'", body), "</svg>")
}

new <- character(); missing <- character()
for (n in setdiff(unique(args), have)) {
  svg <- suppressWarnings(fetch(n))
  if (is.na(svg)) missing <- c(missing, n) else new <- c(new, sprintf('  "%s": "%s",', n, svg))
}
if (length(new)) {
  # The map's last entry may lack its comma.
  if (!grepl(",$", lines[to - 1])) lines[to - 1] <- paste0(lines[to - 1], ",")
  writeLines(c(lines[seq_len(to - 1)], new, lines[to:length(lines)]), sheet)
  cat("added", length(new), "glyphs:", sub('^  "([^"]+)".*', "\\1", new), "\n")
}
if (length(missing)) stop("glyphs.R: Tabler ", TABLER, " has no outline icon named ", paste(missing, collapse = ", "), call. = FALSE)
