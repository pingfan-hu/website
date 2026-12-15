// Hairline: images drawn from specs by one engine, so that every image is
// made of the same parts in the same places and can be drawn again exactly.
// The canonical copy lives in the ph-image skill (hairline/engine.js); a
// project that uses it keeps a verbatim copy and never edits it there. The
// same drawing is shot to PNGs (hairline/shoot.R, light and dark) and runs
// live in a page, where it answers the pointer.
//
// Two canvases:
// - A banner (the default): 1376 x 768, and a canvas, not a template: its
//   words stand where its picture wants them (`layout`). Beside a 3 x 3
//   stage, at its left or its right; in one line over a stage the canvas's
//   width; or in a corner of a picture that takes the whole canvas. Cells
//   are 208 square, with a 32 gutter.
// - A figure (`canvas: { cols, rows }`): no words, a stage of cols x rows
//   cells with a 48 margin all round, the canvas its size.
// Every part sits on the stage's grid: `at` is its top-left cell (half and
// quarter steps allowed, to center a part or set four in a row), `span` its
// size in cells, and a part's size is its span less the gutter.
// - The parts: a tile (one Tabler icon, a caption under it), a window (a
//   title bar over one of a fixed set of contents, drawn as bars and
//   shapes), a figure (a thing drawn as it looks: a car, a turbine, a
//   cloud), a chip (a callout), and a layer (a plane seen at a slant, with
//   nodes). Links between parts are hairlines that run straight where they
//   can and end in a small arrowhead, so a row of parts reads as a flow.
// - An image is one picture, read in about three seconds: a few large
//   things, almost no words. The words in a picture are a caption under a
//   part or a callout's name, in one size (26) in the chrome face.
// - A banner's title takes the largest of a few sizes at which its longest
//   line fits; no line of keywords stands under it.
// - One part per image is the key: drawn in the image's color, standing
//   forward with a soft shade. Everything else is the muted ink and two
//   grays, so the color is spent once.
// - Under the pointer, each part moves by its depth (windows behind, tiles
//   nearer, the key nearest, a layer by its own place in a stack), with a
//   spring, the links follow their ends, and what turns (a turbine's
//   blades, a gear) turns.
//
// Live in a page: load the specs (window.HAIRLINE_SPECS = { id: spec }) and
// then this script; every <img> whose file name, without .png, is a spec's
// id is drawn live in its place, once Optima and Maple Mono are in.

(function () {
  "use strict";

  // Two fruits Tabler has not, banana and pear, are drawn here in its manner
  // (the 24 grid, an outline); hairline/add_icons.R keeps them.
  // Tabler outline icons (MIT, tabler.io/icons, v3.31.0), path data on their
  // 24 grid: the same family as the site's glyphs.
  var ICONS = {"alert-triangle":"M12 9v4M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0zM12 16h.01","app-window":"M3 5m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2zM6 8h.01M9 8h.01","apple":"M4 11.319c0 3.102 .444 5.319 2.222 7.978c1.351 1.797 3.156 2.247 5.08 .988c.426 -.268 .97 -.268 1.397 0c1.923 1.26 3.728 .809 5.079 -.988c1.778 -2.66 2.222 -4.876 2.222 -7.977c0 -2.661 -1.99 -5.32 -4.444 -5.32c-1.267 0 -2.41 .693 -3.22 1.44a.5 .5 0 0 1 -.672 0c-.809 -.746 -1.953 -1.44 -3.22 -1.44c-2.454 0 -4.444 2.66 -4.444 5.319M7 12c0 -1.47 .454 -2.34 1.5 -3M12 7c0 -1.2 .867 -4 3 -4","apps":"M4 4m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM4 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM14 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM14 7l6 0M17 4l0 6","arrows-exchange":"M7 10h14l-4 -4M17 14h-14l4 4","arrows-shuffle":"M18 4l3 3l-3 3M18 20l3 -3l-3 -3M3 7h3a5 5 0 0 1 5 5a5 5 0 0 0 5 5h5M21 7h-5a4.978 4.978 0 0 0 -3 1m-4 8a4.984 4.984 0 0 1 -3 1h-3","banana":"M17.5 5.5l.6 -2.5h1.7l-.7 3.1c-1 8.2 -7.6 12.9 -14.5 11.9c-1.1 -.2 -1.2 -1.8 -.2 -2.1c5.6 -.7 10.7 -4.4 13.1 -10.4zM5.2 15.9c4.6 -.4 9.4 -3.6 11.7 -8.9","battery-charging":"M16 7h1a2 2 0 0 1 2 2v.5a.5 .5 0 0 0 .5 .5a.5 .5 0 0 1 .5 .5v3a.5 .5 0 0 1 -.5 .5a.5 .5 0 0 0 -.5 .5v.5a2 2 0 0 1 -2 2h-2M8 7h-2a2 2 0 0 0 -2 2v6a2 2 0 0 0 2 2h1M12 8l-2 4h3l-2 4","bolt":"M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11","book":"M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6l0 13M12 6l0 13M21 6l0 13","bookmark":"M18 7v14l-6 -4l-6 4v-14a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4z","books":"M5 4m0 1a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1zM9 4m0 1a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1zM5 8h4M9 16h4M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041zM14 9l4 -1M16 16l3.923 -.98","brand-docker":"M22 12.54c-1.804 -.345 -2.701 -1.08 -3.523 -2.94c-.487 .696 -1.102 1.568 -.92 2.4c.028 .238 -.32 1 -.557 1h-14c0 5.208 3.164 7 6.196 7c4.124 .022 7.828 -1.376 9.854 -5c1.146 -.101 2.296 -1.505 2.95 -2.46zM5 10h3v3h-3zM8 10h3v3h-3zM11 10h3v3h-3zM8 7h3v3h-3zM11 7h3v3h-3zM11 4h3v3h-3zM4.571 18c1.5 0 2.047 -.074 2.958 -.78M10 16l0 .01","brand-git":"M16 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M12 8m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M12 16m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M12 15v-6M15 11l-2 -2M11 7l-1.9 -1.9M13.446 2.6l7.955 7.954a2.045 2.045 0 0 1 0 2.892l-7.955 7.955a2.045 2.045 0 0 1 -2.892 0l-7.955 -7.955a2.045 2.045 0 0 1 0 -2.892l7.955 -7.955a2.045 2.045 0 0 1 2.892 0z","brand-github":"M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5","brand-python":"M12 9h-7a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h3M12 15h7a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-3M8 9v-4a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v5a2 2 0 0 1 -2 2h-4a2 2 0 0 0 -2 2v5a2 2 0 0 0 2 2h4a2 2 0 0 0 2 -2v-4M11 6l0 .01M13 18l0 .01","brand-ubuntu":"M12 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17.723 7.41a7.992 7.992 0 0 0 -3.74 -2.162m-3.971 0a7.993 7.993 0 0 0 -3.789 2.216m-1.881 3.215a8 8 0 0 0 -.342 2.32c0 .738 .1 1.453 .287 2.132m1.96 3.428a7.993 7.993 0 0 0 3.759 2.19m4 0a7.993 7.993 0 0 0 3.747 -2.186m1.962 -3.43a8.008 8.008 0 0 0 .287 -2.131c0 -.764 -.107 -1.503 -.307 -2.203M5 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M19 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","briefcase":"M3 7m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2zM8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2M12 12l0 .01M3 13a20 20 0 0 0 18 0","building":"M3 21l18 0M9 8l1 0M9 12l1 0M9 16l1 0M14 8l1 0M14 12l1 0M14 16l1 0M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16","building-bank":"M3 21l18 0M3 10l18 0M5 6l7 -3l7 3M4 10l0 11M20 10l0 11M8 14l0 3M12 14l0 3M16 14l0 3","building-skyscraper":"M3 21l18 0M5 21v-14l8 -4v18M19 21v-10l-6 -4M9 9l0 .01M9 12l0 .01M9 15l0 .01M9 18l0 .01","bulb":"M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3M9.7 17l4.6 0","calendar":"M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12zM16 3v4M8 3v4M4 11h16M11 15h1M12 15v3","car":"M7 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M5 17h-2v-6l2 -5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0h-6m-6 -6h15m-6 0v-5","cat":"M20 3v10a8 8 0 1 1 -16 0v-10l3.432 3.432a7.963 7.963 0 0 1 4.568 -1.432c1.769 0 3.403 .574 4.728 1.546l3.272 -3.546zM2 16h5l-4 4M22 16h-5l4 4M12 16m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M9 11v.01M15 11v.01","certificate":"M15 15m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M13 17.5v4.5l2 -1.5l2 1.5v-4.5M10 19h-5a2 2 0 0 1 -2 -2v-10c0 -1.1 .9 -2 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -1 1.73M6 9l12 0M6 12l3 0M6 15l2 0","charging-pile":"M18 7l-1 1M14 11h1a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0v-7l-3 -3M4 20v-14a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v14M9 11.5l-1.5 2.5h3l-1.5 2.5M3 20l12 0M4 8l10 0","chart-bar":"M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM4 20h14","chart-line":"M4 19l16 0M4 15l4 -6l4 2l4 -5l4 4","check":"M5 12l5 5l10 -10","cherry":"M7.5 16.5m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0M17 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M9 13c.366 -2 1.866 -3.873 4.5 -5.6M17 15c-1.333 -2.333 -2.333 -5.333 -1 -9M5 6c3.667 -2.667 7.333 -2.667 11 0c-3.667 2.667 -7.333 2.667 -11 0","chevron-down":"M6 9l6 6l6 -6","circle-check":"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M9 12l2 2l4 -4","clipboard-check":"M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2M9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2zM9 14l2 2l4 -4","clock":"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0M12 7v5l3 3","cloud":"M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878","cloud-upload":"M7 18a4.6 4.4 0 0 1 0 -9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1M9 15l3 -3l3 3M12 12l0 9","code":"M7 8l-4 4l4 4M17 8l4 4l-4 4M14 4l-4 16","coin":"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M14.8 9a2 2 0 0 0 -1.8 -1h-2a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4h-2a2 2 0 0 1 -1.8 -1M12 7v10","command":"M7 9a2 2 0 1 1 2 -2v10a2 2 0 1 1 -2 -2h10a2 2 0 1 1 -2 2v-10a2 2 0 1 1 2 2h-10","credit-card":"M3 5m0 3a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3zM3 10l18 0M7 15l.01 0M11 15l2 0","currency-dollar":"M16.7 8a3 3 0 0 0 -2.7 -2h-4a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6h-4a3 3 0 0 1 -2.7 -2M12 3v3m0 12v3","database":"M12 6m-8 0a8 3 0 1 0 16 0a8 3 0 1 0 -16 0M4 6v6a8 3 0 0 0 16 0v-6M4 12v6a8 3 0 0 0 16 0v-6","device-desktop":"M3 5a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-10zM7 20h10M9 16v4M15 16v4","dog":"M11 5h2M19 12c-.667 5.333 -2.333 8 -5 8h-4c-2.667 0 -4.333 -2.667 -5 -8M11 16c0 .667 .333 1 1 1s1 -.333 1 -1h-2zM12 18v2M10 11v.01M14 11v.01M5 4l6 .97l-6.238 6.688a1.021 1.021 0 0 1 -1.41 .111a.953 .953 0 0 1 -.327 -.954l1.975 -6.815zM19 4l-6 .97l6.238 6.688c.358 .408 .989 .458 1.41 .111a.953 .953 0 0 0 .327 -.954l-1.975 -6.815z","download":"M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2M7 11l5 5l5 -5M12 4l0 12","eye":"M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6","file":"M14 3v4a1 1 0 0 0 1 1h4M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z","file-code":"M14 3v4a1 1 0 0 0 1 1h4M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2zM10 13l-1 2l1 2M14 13l1 2l-1 2","file-settings":"M12 14m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M12 10.5v1.5M12 16v1.5M15.031 12.25l-1.299 .75M10.268 15l-1.3 .75M15 15.803l-1.285 -.773M10.285 12.97l-1.285 -.773M14 3v4a1 1 0 0 0 1 1h4M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z","file-text":"M14 3v4a1 1 0 0 0 1 1h4M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2zM9 9l1 0M9 13l6 0M9 17l6 0","file-type-pdf":"M14 3v4a1 1 0 0 0 1 1h4M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6M17 18h2M20 15h-3v6M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1z","flask":"M9 3l6 0M10 9l4 0M10 3v6l-4 11a.7 .7 0 0 0 .5 1h11a.7 .7 0 0 0 .5 -1l-4 -11v-6","folder":"M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2","forms":"M12 3a3 3 0 0 0 -3 3v12a3 3 0 0 0 3 3M6 3a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3M13 7h7a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-7M5 7h-1a1 1 0 0 0 -1 1v8a1 1 0 0 0 1 1h1M17 12h.01M13 12h.01","gauge":"M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M13.41 10.59l2.59 -2.59M7 12a5 5 0 0 1 5 -5","git-branch":"M7 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M7 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M7 8l0 8M9 18h6a2 2 0 0 0 2 -2v-5M14 14l3 -3l3 3","git-commit":"M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M12 3l0 6M12 15l0 6","git-merge":"M7 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M7 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M7 8l0 8M7 8a4 4 0 0 0 4 4h4","git-pull-request":"M6 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M6 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M18 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M6 8l0 8M11 6h5a2 2 0 0 1 2 2v8M14 9l-3 -3l3 -3","key":"M16.555 3.843l3.602 3.602a2.877 2.877 0 0 1 0 4.069l-2.643 2.643a2.877 2.877 0 0 1 -4.069 0l-.301 -.301l-6.558 6.558a2 2 0 0 1 -1.239 .578l-.175 .008h-1.172a1 1 0 0 1 -.993 -.883l-.007 -.117v-1.172a2 2 0 0 1 .467 -1.284l.119 -.13l.414 -.414h2v-2h2v-2l2.144 -2.144l-.301 -.301a2.877 2.877 0 0 1 0 -4.069l2.643 -2.643a2.877 2.877 0 0 1 4.069 0zM15 9h.01","keyboard":"M2 6m0 2a2 2 0 0 1 2 -2h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2zM6 10l0 .01M10 10l0 .01M14 10l0 .01M18 10l0 .01M6 14l0 .01M18 14l0 .01M10 14l4 .01","leaf":"M5 21c.5 -4.5 2.5 -8 7 -10M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3z","lemon":"M17.536 3.393c3.905 3.906 3.905 10.237 0 14.143c-3.906 3.905 -10.237 3.905 -14.143 0l14.143 -14.143M5.868 15.06a6.5 6.5 0 0 0 9.193 -9.192M10.464 10.464l4.597 4.597M10.464 10.464v6.364M10.464 10.464h6.364","link":"M9 15l6 -6M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463","list-check":"M3.5 5.5l1.5 1.5l2.5 -2.5M3.5 11.5l1.5 1.5l2.5 -2.5M3.5 17.5l1.5 1.5l2.5 -2.5M11 6l9 0M11 12l9 0M11 18l9 0","lock":"M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6zM11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0M8 11v-4a4 4 0 1 1 8 0v4","map-pin":"M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0z","markdown":"M3 5m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2zM7 15v-6l2 2l2 -2v6M14 13l2 2l2 -2m-2 2v-6","message-circle":"M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1","messages":"M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2","microphone":"M9 2m0 3a3 3 0 0 1 3 -3h0a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3h0a3 3 0 0 1 -3 -3zM5 10a7 7 0 0 0 14 0M8 21l8 0M12 17l0 4","minus":"M5 12l14 0","moon":"M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z","notebook":"M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-11a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1m3 0v18M13 8l2 0M13 12l2 0","package":"M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5M12 12l8 -4.5M12 12l0 9M12 12l-8 -4.5M16 5.25l-8 4.5","pear":"M12 5.5v-2.5M12 4.5c1 -1.4 2.6 -1.7 3.6 -1.2M12 5.5c-2 0 -3.1 1.5 -3.1 3.3c0 1.7 -.6 2.5 -1.7 3.7c-1.2 1.4 -1.5 3 -1.1 4.6c.6 2.4 3.1 3.9 5.9 3.9s5.3 -1.5 5.9 -3.9c.4 -1.6 .1 -3.2 -1.1 -4.6c-1.1 -1.2 -1.7 -2 -1.7 -3.7c0 -1.8 -1.1 -3.3 -3.1 -3.3z","pencil":"M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4M13.5 6.5l4 4","photo":"M15 8h.01M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12zM3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3","plane":"M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2 -7h-4l-2 2h-3l2 -4l-2 -4h3l2 2h4l-2 -7h3z","player-play":"M7 4v16l13 -8z","player-track-prev":"M21 5v14l-8 -7zM10 5v14l-8 -7z","plug":"M9.785 6l8.215 8.215l-2.054 2.054a5.81 5.81 0 1 1 -8.215 -8.215l2.054 -2.054zM4 20l3.5 -3.5M15 4l-3.5 3.5M20 9l-3.5 3.5","plus":"M12 5l0 14M5 12l14 0","pointer":"M7.904 17.563a1.2 1.2 0 0 0 2.228 .308l2.09 -3.093l4.907 4.907a1.067 1.067 0 0 0 1.509 0l1.047 -1.047a1.067 1.067 0 0 0 0 -1.509l-4.907 -4.907l3.113 -2.09a1.2 1.2 0 0 0 -.309 -2.228l-13.582 -3.904l3.904 13.563z","presentation":"M3 4l18 0M4 4v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-10M12 16l0 4M9 20l6 0M8 12l3 -3l2 2l3 -3","puzzle":"M4 7h3a1 1 0 0 0 1 -1v-1a2 2 0 0 1 4 0v1a1 1 0 0 0 1 1h3a1 1 0 0 1 1 1v3a1 1 0 0 0 1 1h1a2 2 0 0 1 0 4h-1a1 1 0 0 0 -1 1v3a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-1a2 2 0 0 0 -4 0v1a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h1a2 2 0 0 0 0 -4h-1a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1","refresh":"M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4","report-analytics":"M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2M9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2zM9 17v-5M12 17v-1M15 17v-3","road":"M4 19l4 -14M16 5l4 14M12 8v-2M12 13v-2M12 18v-2","robot":"M6 4m0 2a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2zM12 2v2M9 12v9M15 12v9M5 16l4 -2M15 14l4 2M9 18h6M10 8v.01M14 8v.01","rocket":"M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3 -5a9 9 0 0 0 6 -8a3 3 0 0 0 -3 -3a9 9 0 0 0 -8 6a6 6 0 0 0 -5 3M7 14a6 6 0 0 0 -3 6a6 6 0 0 0 6 -3M15 9m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0","route":"M3 19a2 2 0 1 0 4 0a2 2 0 0 0 -4 0M19 7a2 2 0 1 0 0 -4a2 2 0 0 0 0 4zM11 19h5.5a3.5 3.5 0 0 0 0 -7h-8a3.5 3.5 0 0 1 0 -7h4.5","school":"M22 9l-10 -4l-10 4l10 4l10 -4v6M6 10.6v5.4a6 3 0 0 0 12 0v-5.4","search":"M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M21 21l-6 -6","send":"M10 14l11 -11M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5","server":"M3 4m0 3a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3zM3 12m0 3a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3zM7 8l0 .01M7 16l0 .01","settings-automation":"M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065zM10 9v6l5 -3z","share":"M6 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M18 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M18 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M8.7 10.7l6.6 -3.4M8.7 13.3l6.6 3.4","shield-check":"M11.46 20.846a12 12 0 0 1 -7.96 -14.846a12 12 0 0 0 8.5 -3a12 12 0 0 0 8.5 3a12 12 0 0 1 -.09 7.06M15 19l2 2l4 -4","ship":"M2 20a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1M4 18l-1 -5h18l-2 4M5 13v-6h8l4 6M7 7v-4h-1","sitemap":"M3 15m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2zM15 15m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2zM9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2zM6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1M12 9l0 3","slash":"M17 5l-10 14","solar-panel":"M4.28 14h15.44a1 1 0 0 0 .97 -1.243l-1.5 -6a1 1 0 0 0 -.97 -.757h-12.44a1 1 0 0 0 -.97 .757l-1.5 6a1 1 0 0 0 .97 1.243zM4 10h16M10 6l-1 8M14 6l1 8M12 14v4M7 18h10","sparkles":"M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z","speakerphone":"M18 8a3 3 0 0 1 0 6M10 8v11a1 1 0 0 1 -1 1h-1a1 1 0 0 1 -1 -1v-5M12 8h0l4.524 -3.77a.9 .9 0 0 1 1.476 .692v12.156a.9 .9 0 0 1 -1.476 .692l-4.524 -3.77h-8a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h8","stack-2":"M12 4l-8 4l8 4l8 -4l-8 -4M4 12l8 4l8 -4M4 16l8 4l8 -4","sun":"M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7","table":"M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14zM3 10h18M10 3v18","tag":"M7.5 7.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M3 6v5.172a2 2 0 0 0 .586 1.414l7.71 7.71a2.41 2.41 0 0 0 3.408 0l5.592 -5.592a2.41 2.41 0 0 0 0 -3.408l-7.71 -7.71a2 2 0 0 0 -1.414 -.586h-5.172a3 3 0 0 0 -3 3z","template":"M4 4m0 1a1 1 0 0 1 1 -1h14a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-14a1 1 0 0 1 -1 -1zM4 12m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM14 12l6 0M14 16l6 0M14 20l6 0","terminal":"M5 7l5 5l-5 5M12 19l7 0","terminal-2":"M8 9l3 3l-3 3M13 15l3 0M3 4m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z","tool":"M7 10h3v-3l-3.5 -3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1 -3 3l-6 -6a6 6 0 0 1 -8 -8l3.5 3.5","tools":"M3 21h4l13 -13a1.5 1.5 0 0 0 -4 -4l-13 13v4M14.5 5.5l4 4M12 8l-5 -5l-4 4l5 5M7 8l-1.5 1.5M16 12l5 5l-4 4l-5 -5M16 17l-1.5 1.5","train":"M21 13c0 -3.87 -3.37 -7 -10 -7h-8M3 15h16a2 2 0 0 0 2 -2M3 6v5h17.5M3 11v4M8 11v-5M13 11v-4.5M3 19h18","trending-up":"M3 17l6 -6l4 4l8 -8M14 7l7 0l0 7","user":"M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2","users":"M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0 -3 -3.85","wand":"M6 21l15 -15l-3 -3l-15 15l3 3M15 6l3 3M9 3a2 2 0 0 0 2 2a2 2 0 0 0 -2 2a2 2 0 0 0 -2 -2a2 2 0 0 0 2 -2M19 13a2 2 0 0 0 2 2a2 2 0 0 0 -2 2a2 2 0 0 0 -2 -2a2 2 0 0 0 2 -2","webhook":"M4.876 13.61a4 4 0 1 0 6.124 3.39h6M15.066 20.502a4 4 0 1 0 1.934 -7.502c-.706 0 -1.424 .179 -2 .5l-3 -5.5M16 8a4 4 0 1 0 -8 0c0 1.506 .77 2.818 2 3.5l-3 5.5","wind":"M5 8h8.5a2.5 2.5 0 1 0 -2.34 -3.24M3 12h15.5a2.5 2.5 0 1 1 -2.34 3.24M4 16h5.5a2.5 2.5 0 1 1 -2.34 3.24","windmill":"M12 12c2.76 0 5 -2.01 5 -4.5s-2.24 -4.5 -5 -4.5v9zM12 12c0 2.76 2.01 5 4.5 5s4.5 -2.24 4.5 -5h-9zM12 12c-2.76 0 -5 2.01 -5 4.5s2.24 4.5 5 4.5v-9zM12 12c0 -2.76 -2.01 -5 -4.5 -5s-4.5 2.24 -4.5 5h9z","world":"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18","world-upload":"M21 12a9 9 0 1 0 -9 9M3.6 9h16.8M3.6 15h8.4M11.578 3a17 17 0 0 0 0 18M12.5 3c1.719 2.755 2.5 5.876 2.5 9M18 21v-7m3 3l-3 -3l-3 3","world-www":"M19.5 7a9 9 0 0 0 -7.5 -4a8.991 8.991 0 0 0 -7.484 4M11.5 3a16.989 16.989 0 0 0 -1.826 4M12.5 3a16.989 16.989 0 0 1 1.828 4M19.5 17a9 9 0 0 1 -7.5 4a8.991 8.991 0 0 1 -7.484 -4M11.5 21a16.989 16.989 0 0 1 -1.826 -4M12.5 21a16.989 16.989 0 0 0 1.828 -4M2 10l1 4l1.5 -4l1.5 4l1 -4M17 10l1 4l1.5 -4l1.5 4l1 -4M9.5 10l1 4l1.5 -4l1.5 4l1 -4"};

  var CELL = 208, GUT = 32, MARGIN = 48;
  var COL_X = 72, COL_W = 568;
  // The canvas and stage for a spec: a banner, or a bare figure.
  function geometry(spec) {
    var c = spec.canvas;
    // A banner is a canvas, and its words stand where its picture wants
    // them (`layout`): at the left of a 3 x 3 stage ("left", the default) or
    // at its right ("right"); in one line over a stage the canvas's width,
    // 6 x 2.4 cells ("top"); or in a corner of a picture that takes the
    // whole canvas, 6 x 3 cells ("scene", the corner named by `words`).
    var L = spec.layout || "left";
    if (!c && L === "top") return { W: 1376, H: 768, sx: 64, sy: 200, cols: 6, rows: 2.4, words: "top" };
    if (!c && L === "scene") return { W: 1376, H: 768, sx: 64, sy: 72, cols: 6, rows: 3, words: "scene" };
    if (!c && L === "right") return { W: 1376, H: 768, sx: 56, sy: 72, cols: 3, rows: 3, words: "right" };
    if (!c) return { W: 1376, H: 768, sx: 696, sy: 72, cols: 3, rows: 3, words: "left" };
    return { W: c.cols * CELL + 2 * MARGIN - GUT, H: c.rows * CELL + 2 * MARGIN - GUT, sx: MARGIN - GUT / 2, sy: MARGIN - GUT / 2, cols: c.cols, rows: c.rows, words: false };
  }
  var SIZES = [152, 136, 120, 108];
  // Words in the picture: one size, in a face whose letters are 0.6 of it
  // wide. A banner is seen in a listing at about a fifth of its size, so
  // no letter in it is under MIN (44, about 9px there): its captions, its
  // callouts, a word in a drawing, and its chip (`tag`, at 52). A figure in
  // a document is seen near its own size and keeps the small scale (26).
  var MONO = 0.6, MIN = 44, FS = 26, FLOOR = 16, CAP = 40, TAG = 28;
  function scale(spec) {
    var lg = !spec.canvas;
    FS = lg ? MIN : 26; FLOOR = lg ? MIN : 16; CAP = lg ? 64 : 40; TAG = lg ? 52 : 28;
    return lg;
  }
  var TILE = 120, BIG = 176, BAR = 44, CARD = 132;
  var NS = "http://www.w3.org/2000/svg";

  // The colors. Light: the site's tokens, the two grays a step firmer, as a
  // banner is seen at a quarter of its size; the ground is the key mixed 11%
  // into the panel. Dark: not the site's dark page but a ground lighter than
  // the card a banner sits in, and it is the key's too: the ground, the panel
  // and the two hairlines are each the key mixed 25% into a neutral gray, so
  // a banner keeps a color of its own in the dark as it has in the light (one
  // slate for every key made a list of banners look alike). The grays are set
  // so that the accent gives the slate #393C48 and its panel #474A57.
  var UI = "font-family:'Maple Mono NF CN','Maple Mono',ui-monospace,Menlo,monospace;";
  var WORDS = "font-family:Optima,'Avenir Next',Avenir,sans-serif;";
  var CSS = [
    ".hl{--panel:#FFFFFF;--ink:#2A2920;--muted:#77746B;--border:#D8D5CA;--border-2:#BDBAAD;--claude:#D97757;",
    "--accent:#5061B3;--ochre:#9E793D;--sage:#578F63;--mauve:#986EA2;--slate:#4489AE;--rose:#AF6974;",
    "--k:var(--accent);--ground:color-mix(in oklab,var(--k) 11%,var(--panel));--soft:color-mix(in oklab,var(--ink) 78%,var(--ground));",
    "--kt:color-mix(in oklab,var(--k) 76%,var(--ink));--shade:color-mix(in oklab,var(--k) 30%,transparent)}",
    ".hl.dark{--ink:#F3F1EA;--muted:#B6B4AE;--claude:#E48D6F;",
    "--accent:#AAB9F3;--ochre:#E2C38E;--sage:#A6D5AF;--mauve:#DDB8E5;--slate:#95CDEE;--rose:#EFB3BB;",
    "--ground:color-mix(in oklab,var(--k) 25%,#191919);--panel:color-mix(in oklab,var(--k) 25%,#2A2A2A);",
    "--border:color-mix(in oklab,var(--k) 25%,#545454);--border-2:color-mix(in oklab,var(--k) 25%,#757575);",
    "--kt:var(--k);--shade:rgb(0 0 0 / 0.28)}",
    ".hl.k-accent{--k:var(--accent)}.hl.k-ochre{--k:var(--ochre)}.hl.k-sage{--k:var(--sage)}.hl.k-mauve{--k:var(--mauve)}.hl.k-slate{--k:var(--slate)}.hl.k-rose{--k:var(--rose)}",
    ".hl svg{display:block;width:100%;height:auto;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}",
    ".hl text{stroke:none}",
    ".hl .ground{fill:var(--ground)}",
    ".hl .t-title{" + WORDS + "fill:var(--ink);letter-spacing:-1px}",
    ".hl .t-lead{" + WORDS + "font-size:52px;fill:var(--soft)}",
    ".hl .t-sub{" + WORDS + "font-size:64px;fill:var(--soft)}",
    ".hl .t-what{" + UI + "font-size:34px;fill:var(--soft)}",
    ".hl .t-tag{" + UI + "font-size:28px;fill:var(--kt)}",
    ".hl .t-cap,.hl .t-code{" + UI + "font-size:26px;fill:var(--soft)}",
    ".hl.lg .t-cap,.hl.lg .t-code{font-size:" + MIN + "px}.hl.lg .t-tag{font-size:52px}.hl.lg .tag{stroke-width:3}",
    ".hl .t-name{" + UI + "font-size:21px;fill:var(--muted)}",
    ".hl .t-btn{" + UI + "font-size:22px;fill:var(--soft)}",
    ".hl .t-card{" + WORDS + "font-size:38px;fill:var(--ink)}",
    ".hl .t-k{fill:var(--kt)}.hl .t-dim{fill:var(--muted)}.hl .t-soft{fill:var(--soft)}",
    ".hl .sil{stroke:var(--muted);fill:var(--panel)}",
    ".hl .pane{stroke:var(--k);fill:color-mix(in oklab,var(--k) 9%,var(--panel))}",
    ".hl .lo{stroke:var(--border)}.hl .mid{stroke:var(--border-2)}.hl .hi{stroke:var(--k)}.hl .ic{stroke:var(--muted)}",
    ".hl .ln{stroke:var(--muted);stroke-width:2.5}",
    ".hl .fill-k{fill:var(--k);stroke:none}.hl .fill-mid{fill:var(--border-2);stroke:none}.hl .fill-mu{fill:var(--muted);stroke:none}.hl .fill-claude{fill:var(--claude);stroke:none}",
    ".hl .glass{stroke:var(--muted);fill:color-mix(in oklab,var(--muted) 15%,var(--panel))}.hl .paper{fill:var(--panel)}.hl .dim{opacity:.55}.hl .tint{fill:color-mix(in oklab,var(--muted) 13%,var(--panel));stroke:none}.hl .net{fill:color-mix(in oklab,var(--muted) 26%,var(--panel));stroke:none}",
    ".hl .t-logo{" + WORDS + "font-weight:700;font-size:60px;fill:var(--soft)}.hl .t-logo.t-k{fill:var(--kt)}",
    ".hl .wash{fill:color-mix(in oklab,var(--k) 16%,var(--panel))}.hl .area{fill:color-mix(in oklab,var(--k) 22%,var(--panel));stroke:none}",
    ".hl .tag{stroke:var(--k);stroke-width:2.5}",
    ".hl .dash{stroke-dasharray:2 9}",
    ".hl .forward{filter:drop-shadow(0 14px 16px var(--shade))}",
    // What moves by itself while the pointer is over the image (`.on`): a
    // caret blinks, a voice's bars rise and fall, a session's steps come one
    // by one, a mark turns, bars grow, cards come out, sparks twinkle.
    "@keyframes hl-blink{50%{--hl-o:0}}@keyframes hl-wave{from{--hl-sy:.3}to{--hl-sy:1}}",
    "@keyframes hl-ring{0%{--hl-o:0;--hl-sx:.82;--hl-sy:.82}35%{--hl-o:1}100%{--hl-o:0;--hl-sx:1.2;--hl-sy:1.2}}",
    "@keyframes hl-turn{to{--hl-r:360deg}}@keyframes hl-step{0%{--hl-o:0}7%,90%{--hl-o:1}100%{--hl-o:0}}",
    "@keyframes hl-grow{from{--hl-sy:.15}}@keyframes hl-pop{from{--hl-o:0;--hl-tx:-22px}}",
    "@keyframes hl-twinkle{from{--hl-o:.25;--hl-sx:.7;--hl-sy:.7}to{--hl-o:1;--hl-sx:1.08;--hl-sy:1.08}}",
    // A flagged cell or a row being written fades in and out; a survey's
    // answer moves from choice to choice and its progress bar advances;
    // a link that carries something (`flow`) runs toward its end.
    // A curve is traced (`dr`, on a path of length 1), and what lies along
    // it appears in its turn (`ap`), once, each time the pointer comes:
    // only for an image that is little but its plot (the logistic curve).
    // A cable carries its current to the car (`flow rev`), a charger's bolt
    // and a night's stars flicker, and the hour moves along a day's load
    // (`run`).
    "@keyframes hl-draw{from{stroke-dashoffset:1}}@keyframes hl-appear{from{--hl-o:0}}@keyframes hl-flow-r{to{stroke-dashoffset:24}}@keyframes hl-run{from{--hl-d:0%}to{--hl-d:100%}}",
    ".hl.on .flow.rev{animation-name:hl-flow-r}.hl .run{opacity:0;offset-rotate:0deg}.hl.on .run{opacity:1;animation:hl-run 5s linear infinite}",
    ".hl.on .dr{stroke-dasharray:1;animation:hl-draw 1s cubic-bezier(.45,0,.2,1) backwards}.hl.on .ap{animation:hl-appear .2s ease-out backwards}",
    "@keyframes hl-fade{from{--hl-o:.2}}@keyframes hl-pick{0%,30%{--hl-o:1}36%,100%{--hl-o:0}}@keyframes hl-pick2{0%,46%{--hl-o:1}52%,100%{--hl-o:0}}@keyframes hl-flow{to{stroke-dashoffset:-24}}@keyframes hl-adv{to{--hl-sx:1.8}}",
    ".hl.on .fl{animation:hl-fade .8s ease-in-out infinite alternate}.hl .pk{opacity:0}.hl .pk.now{opacity:1}.hl.on .pk{animation:hl-pick 3.6s infinite}",
    ".hl.on .flow{stroke-dasharray:12 12;animation:hl-flow .7s linear infinite}.hl .adv{transform-box:fill-box;transform-origin:left center}.hl.on .adv{animation:hl-adv 3.6s ease-in-out infinite alternate}",
    ".hl.lg .t-btn{font-size:" + MIN + "px}.hl .t-set{" + WORDS + "font-size:58px;fill:var(--ink);letter-spacing:-.5px}",
    ".hl .in-pane{stroke:color-mix(in oklab,var(--k) 9%,var(--panel))}.hl .in-sil{stroke:var(--panel)}",
    ".hl .wv,.hl .ring,.hl .turn,.hl .gr,.hl .grx,.hl .tw{transform-box:fill-box;transform-origin:center}.hl .gr{transform-origin:center bottom}.hl .grx{transform-origin:left center}.hl .ring{opacity:0}",
    "@keyframes hl-growx{from{--hl-sx:.15}}.hl.on .grx{animation:hl-growx .7s cubic-bezier(.2,.8,.2,1) backwards}",
    ".hl.on .caret{animation:hl-blink 1s steps(1) infinite}.hl.on .wv{animation:hl-wave .7s ease-in-out infinite alternate}",
    ".hl.on .ring{animation:hl-ring 1.5s ease-out infinite}.hl.on .turn{animation:hl-turn 1.8s linear infinite}",
    ".hl.on .st{animation:hl-step 3.6s ease-in-out infinite backwards}.hl.on .gr{animation:hl-grow .7s cubic-bezier(.2,.8,.2,1) backwards}",
    "@keyframes hl-nudge{to{--hl-tx:10px}}.hl.on .nd{animation:hl-nudge .7s ease-in-out infinite alternate}" +
    "@keyframes hl-wink{0%,90%,100%{--hl-sy:1}95%{--hl-sy:.1}}.hl .wk{transform-box:fill-box;transform-origin:center}.hl.on .wk{animation:hl-wink 2.8s infinite}" +
    ".hl.on .pop{animation:hl-pop .5s cubic-bezier(.2,.8,.2,1) backwards}.hl.on .tw{animation:hl-twinkle .9s ease-in-out infinite alternate}",
    // The keyframes move these numbers, and a shape's opacity, transform or place on its path reads them. A keyframe of `opacity` or `transform` itself has the browser lift the whole image into layers while the pointer is over it (up to 60 for one card of a listing) and drop them when it leaves; a number draws again only the shape that reads it. Each number rests at what the shape shows without it.
    "@property --hl-o{syntax:'<number>';inherits:false;initial-value:1}@property --hl-sx{syntax:'<number>';inherits:false;initial-value:1}@property --hl-sy{syntax:'<number>';inherits:false;initial-value:1}",
    "@property --hl-r{syntax:'<angle>';inherits:false;initial-value:0deg}@property --hl-tx{syntax:'<length>';inherits:false;initial-value:0px}@property --hl-d{syntax:'<length-percentage>';inherits:false;initial-value:0%}",
    ".hl.on :is(.caret,.ring,.st,.pop,.tw,.ap,.fl,.pk){opacity:var(--hl-o)}.hl.on :is(.pk,.ring){--hl-o:0}.hl.on .pk.now{--hl-o:1}",
    ".hl.on :is(.wv,.ring,.turn,.gr,.grx,.pop,.tw,.adv,.nd,.wk){transform:translateX(var(--hl-tx)) rotate(var(--hl-r)) scale(var(--hl-sx),var(--hl-sy))}.hl.on .run{offset-distance:var(--hl-d)}"
  ].join("");

  function injectStyle() {
    if (document.getElementById("hl-style")) return;
    var s = document.createElement("style");
    s.id = "hl-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ---- Marks every part is drawn with. ----
  function n1(v) { return Math.round(v * 10) / 10; }
  function line(x1, y1, x2, y2, cls, w) {
    return '<path class="' + cls + '" d="M' + n1(x1) + " " + n1(y1) + "L" + n1(x2) + " " + n1(y2) + '"' + (w ? ' stroke-width="' + w + '"' : "") + "/>";
  }
  function rect(x, y, w, h, r, cls) {
    return '<rect class="' + cls + '" x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + r + '"/>';
  }
  function dot(x, y, r, cls) { return '<circle class="' + cls + '" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '"/>'; }
  function rows(x, y, w, ks, step, cls, bottom) {
    var s = "";
    for (var i = 0; i < ks.length && y <= bottom; i++, y += step) s += line(x, y, x + w * ks[i], y, cls);
    return s;
  }
  function txt(x, y, s, cls, anchor, size) {
    return '<text class="' + cls + '" x="' + n1(x) + '" y="' + n1(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") +
      (size && size !== FS ? ' style="font-size:' + size + 'px"' : "") + ">" + esc(s) + "</text>";
  }
  // The size at which a word fits a width: the picture's size, or less.
  function fit(s, w, size, min) { return Math.max(min || FLOOR, Math.min(size || FS, Math.floor(w / (String(s).length * MONO)))); }
  function fitAll(list, w, lead) {
    var n = 1;
    list.forEach(function (s) { n = Math.max(n, String(s).length); });
    return Math.max(18, FLOOR, Math.min(FS, Math.floor((w - (lead || 0)) / (n * MONO))));
  }
  function icon(name, x, y, size, cls, sw) {
    var d = ICONS[name];
    if (!d) throw new Error("hairline: no icon " + name);
    var k = size / 24;
    return '<path class="' + cls + '" d="' + d + '" transform="translate(' + n1(x) + " " + n1(y) + ") scale(" + k + ')" stroke-width="' + ((sw || 3) / k) + '"/>';
  }
  // A question's words over a part, and their height with the gap under them.
  // `q: true` is a question drawn as a bar, where its words are not the point.
  function ask(b, q) { return q === true ? line(b.x, b.y + 12, b.x + b.w * 0.6, b.y + 12, "ic", 7) : q ? txt(b.x, b.y + Math.round(FS * 0.8), q, "t-code", null, fit(q, b.w)) : ""; }
  function askH(q) { return q === true ? 44 : q ? FS + 30 : 0; }
  // A line of words with one of them (`w`) in the key's color.
  function said(x, y, t, w, cls, anchor) {
    var i = w ? t.indexOf(w) : -1, a = anchor ? ' text-anchor="' + anchor + '"' : "";
    if (i < 0) return txt(x, y, t, cls, anchor);
    return '<text class="' + cls + '" x="' + n1(x) + '" y="' + n1(y) + '"' + a + ">" + esc(t.slice(0, i)) + '<tspan class="t-k">' + esc(w) + "</tspan>" + esc(t.slice(i + w.length)) + "</text>";
  }
  // The timing of the choice that moves among n under the pointer, the
  // `pick` shown at rest.
  function cycle(i, pick, n) { return ' style="animation-delay:' + (((i - pick + n) % n) * 1.2).toFixed(1) + "s;animation-duration:" + (n * 1.2).toFixed(1) + 's"'; }
  function tick(x, y, cls) { return '<path class="' + cls + '" d="M' + n1(x) + " " + n1(y) + 'l6 6 11 -13"/>'; }
  // A four-pointed star of radius r, for what is new or shines.
  function star4(x, y, r) { var a = r * 0.28, e = r - a; return "M" + n1(x) + " " + n1(y - r) + "l" + n1(a) + " " + n1(e) + " " + n1(e) + " " + n1(a) + " " + n1(-e) + " " + n1(a) + " " + n1(-a) + " " + n1(e) + " " + n1(-a) + " " + n1(-e) + " " + n1(-e) + " " + n1(-a) + " " + n1(e) + " " + n1(-a) + "Z"; }
  function spark(x, y) { return '<path class="fill-claude" d="M' + n1(x) + " " + n1(y - 11) + 'l3.5 7.5 7.5 3.5 -7.5 3.5 -3.5 7.5 -3.5 -7.5 -7.5 -3.5 7.5 -3.5z"/>'; }
  function axes(b) { return '<path class="ic" d="M' + b.x + " " + b.y + "V" + (b.y + b.h) + "H" + (b.x + b.w) + '"/>'; }
  // The key part alone is in color: in any other, an accent is the muted ink.
  function tone(p) { return p.key ? { hi: "hi", fill: "fill-k", tk: " t-k", wash: " wash" } : { hi: "ic", fill: "fill-mu", tk: "", wash: "" }; }
  // A person, head and shoulders, as the site's photo shows him: dark
  // hair, glasses (the tone's accent), a scarf; under the pointer the eyes
  // blink. Drawn on a grid of 100 in a box z wide at (x, y); `s0` is the
  // scale the box is drawn at already (1 in a window, a figure's own in a
  // figure), so the strokes keep the picture's weight.
  // A real photo in a frame, where a part is given one (`photo`, the
  // image's address): cut to the frame's shape, its middle kept, and the
  // frame's hairline drawn over its edge.
  var CLIPS = 0;
  function photo(x, y, w, h, r, href) {
    var id = "hl-ph-" + (++CLIPS);
    return '<clipPath id="' + id + '">' + rect(x, y, w, h, r, "") + '</clipPath><image href="' + esc(href) + '" x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + id + ')"/>' + rect(x, y, w, h, r, "mid");
  }
  // A word in the words' face (Optima), `size` canvas pixels tall however
  // it is scaled (`s0`, as for `bust`): for words that stand in a drawing.
  function word(x, y, t, cls, size, s0, anchor) {
    return '<text class="' + cls + '" x="' + n1(x) + '" y="' + n1(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") + ' style="font-size:' + n1(size / (s0 || 1)) + 'px">' + esc(t) + "</text>";
  }
  function homeWords(b, p, c) {
    var ps = Math.round(Math.min(b.h * 0.5, b.w * 0.4)), px = b.x + b.w - ps, lw = px - 32 - b.x, s = "", z = 28, NOTE = 34;
    s += p.photo ? photo(px, b.y, ps, ps, 14, p.photo) : rect(px, b.y, ps, ps, 14, "mid") + bust(px, b.y, ps, c, 1);
    s += line(b.x, b.y + 14, b.x + lw * 0.66, b.y + 14, c.hi, 11);
    p.facts.forEach(function (f, i) { var y = b.y + 72 + i * 46; s += icon(f[0], b.x, y - z + 3, z, "ic") + word(b.x + z + 12, y, f[1], "t-card t-dim", NOTE); });
    var bh = p.buttons ? 56 : 44, by = b.y + ps - bh, bx = b.x;
    (p.buttons || [null, null]).forEach(function (t, i) {
      var w = t ? Math.round(t.length * MIN * 0.56) + 44 : [112, 84][i];
      s += rect(bx, by, w, bh, bh / 2, "mid") + (t ? word(bx + w / 2, by + bh / 2 + 12, t, "t-card t-dim", NOTE, 1, "middle") : line(bx + w * 0.28, by + bh / 2, bx + w * 0.72, by + bh / 2, "mid"));
      bx += w + 14;
    });
    var ws = p.works || [], gap = 12, cy = b.y + ps + 24, rh = (b.y + b.h - cy - gap * (ws.length - 1)) / ws.length;
    ws.forEach(function (w, j) {
      var y = cy + j * (rh + gap), m = y + rh / 2 + 12, mz = 48, tx = b.x + 24;
      if (w[0]) { s += mark(tx, y + (rh - mz) / 2, mz, w[0], c); tx += mz + 18; }
      s += rect(b.x, y, b.w, rh, 12, "mid") + word(tx, m, w[1], "t-card t-dim", NOTE) + (w[2] ? word(b.x + b.w - 24, m, w[2], "t-card t-dim", NOTE, 1, "end") : "");
    });
    return s;
  }
  // A work's mark before its name, z square: its own logo where `m` is an
  // image's address, or else a Tabler icon in the key on a soft tile, in
  // the manner of an app icon.
  function mark(x, y, z, m, c) {
    if (/[\/.]/.test(m)) return '<image href="' + esc(m) + '" x="' + n1(x) + '" y="' + n1(y) + '" width="' + z + '" height="' + z + '"/>';
    var r = Math.round(z * 0.2), pad = z * 0.08;
    return rect(x + pad, y + pad, z - 2 * pad, z - 2 * pad, r, "net") + icon(m, x + z * 0.19, y + z * 0.19, z * 0.62, c.hi, 3);
  }
  function bust(x, y, z, c, s0) {
    var k = z / 100;
    return '<g transform="translate(' + n1(x) + " " + n1(y) + ") scale(" + k.toFixed(4) + ')" stroke-width="' + (3 / (s0 * k)).toFixed(3) + '">' +
      '<path class="sil" d="M14 100C16 81 30 72 50 72C70 72 84 81 86 100"/><path class="sil" d="M43 58V73M57 58V73"/>' +
      '<path class="mid" d="M34 75C41 85 59 85 66 75M57 83L62 99"/>' +
      '<ellipse class="sil" cx="50" cy="43" rx="16" ry="19"/>' +
      '<path class="fill-mu" d="M33.5 44C30 23 42 18.5 52 19.5C64 20 70 28 66.5 42C65.5 36 62.5 32.5 58 31.5C50 34 40 36.5 33.5 44Z"/>' +
      '<g class="wk"><circle class="fill-mu" cx="43" cy="46" r="1.7"/><circle class="fill-mu" cx="57" cy="46" r="1.7"/></g>' +
      '<rect class="' + c.hi + '" x="36.5" y="41" width="13" height="9.5" rx="3.5"/><rect class="' + c.hi + '" x="50.5" y="41" width="13" height="9.5" rx="3.5"/><path class="' + c.hi + '" d="M49.5 44.5H50.5"/></g>';
  }

  // ---- The contents a window can hold, each drawn in its body box. ----
  var BODY = {
    lines: function (b) { return rows(b.x, b.y + 6, b.w, [0.92, 0.7, 0.84, 0.56, 0.78, 0.64, 0.88, 0.5], 32, "mid", b.y + b.h); },
    // A web page: a mark and the menu's words, a portrait beside a name and
    // two buttons, and three cards along the foot.
    page: function (b, p, c) {
      var s = dot(b.x + 9, b.y + 10, 9, c.fill), x = b.x + b.w, nav = p.nav || [];
      for (var i = nav.length - 1; i >= 0; i--) {
        x -= nav[i].length * 21 * MONO;
        s += txt(x, b.y + 18, nav[i], "t-name" + (i === 0 ? c.tk : ""));
        x -= 24;
      }
      if (!nav.length) s += rows(b.x + b.w * 0.5, b.y + 10, b.w * 0.5, [1], 1, "mid", b.y + 10);
      var hy = b.y + 54, r = 50, tx = b.x + 2 * r + 34, tw = b.w - 2 * r - 34;
      s += dot(b.x + r, hy + r, r, c.hi + c.wash) + icon("user", b.x + r - 26, hy + r - 26, 52, c.hi);
      s += line(tx, hy + 12, tx + tw * 0.52, hy + 12, "ic", 9) + rows(tx, hy + 44, tw, [0.94, 0.78], 26, "mid", hy + 80);
      s += rect(tx, hy + 92, 128, 38, 19, c.hi + c.wash) + line(tx + 34, hy + 111, tx + 94, hy + 111, c.hi);
      s += rect(tx + 144, hy + 92, 128, 38, 19, "mid") + line(tx + 178, hy + 111, tx + 238, hy + 111, "mid");
      var ch = 60, cy = b.y + b.h - ch, cw = (b.w - 32) / 3;
      for (var j = 0; j < 3; j++) {
        var cx = b.x + j * (cw + 16);
        s += rect(cx, cy, cw, ch, 12, "mid") + dot(cx + 28, cy + ch / 2, 11, "ic") + line(cx + 54, cy + 22, cx + cw - 22, cy + 22, "mid") + line(cx + 54, cy + 40, cx + cw - 54, cy + 40, "lo");
      }
      return s;
    },
    // A personal site's front page, as the website's homepage stands: the
    // name, three facts and two buttons at the left, the photo at the right
    // (the person, `bust`), three work cards over their drawers below.
    // With words (`facts`, each [icon, words]; `buttons`; `works`, each
    // [name, where]), the facts and buttons say them, and the works stand
    // as rows, as the homepage stacks its cards on a narrow screen, since a
    // name at the floor does not fit a card a third of the page wide.
    home: function (b, p, c) {
      if (p.facts) return homeWords(b, p, c);
      var ps = Math.round(Math.min(b.h * 0.56, b.w * 0.36)), px = b.x + b.w - ps, lw = px - 40 - b.x, s = "";
      s += p.photo ? photo(px, b.y, ps, ps, 14, p.photo) : rect(px, b.y, ps, ps, 14, "mid") + bust(px, b.y, ps, c, 1);
      s += line(b.x, b.y + 16, b.x + lw * 0.66, b.y + 16, c.hi, 11);
      [0.86, 0.98, 0.78].forEach(function (k, i) { var y = b.y + 58 + i * 30; s += dot(b.x + 6, y, 5, "fill-mu") + line(b.x + 24, y, b.x + 24 + (lw - 24) * k, y, "mid"); });
      var by = b.y + ps - 40;
      s += rect(b.x, by, 112, 40, 20, "mid") + line(b.x + 32, by + 20, b.x + 80, by + 20, "mid") + rect(b.x + 128, by, 84, 40, 20, "mid") + line(b.x + 156, by + 20, b.x + 184, by + 20, "mid");
      var cy = b.y + ps + 28, ch = b.y + b.h - cy, cw = (b.w - 40) / 3, dh = Math.round(ch * 0.3);
      for (var j = 0; j < 3; j++) {
        var cx = b.x + j * (cw + 20);
        s += rect(cx, cy, cw, ch, 12, "mid") + line(cx, cy + ch - dh, cx + cw, cy + ch - dh, "lo");
        s += line(cx + 20, cy + 26, cx + cw * 0.5, cy + 26, "ic", 6) + rows(cx + 20, cy + 58, cw - 44, [1, 0.7], 26, "mid", cy + ch - dh - 12);
        if (j) s += rect(cx + cw - 52, cy + 14, 34, 34, 8, "mid");
        s += line(cx + cw * 0.3, cy + ch - dh / 2, cx + cw * 0.7, cy + ch - dh / 2, "lo");
      }
      return s;
    },
    // A terminal. `lines` are its lines, each led by two characters: "$ " a
    // command, "> " what was asked of an agent, "* " the agent speaking,
    // "+ " a step done, "- " what came back.
    term: function (b, p, c) {
      var s = "";
      if (!p.lines) {
        s = '<path class="' + c.hi + '" d="M' + b.x + " " + (b.y + 2) + 'l10 9 -10 9"/>' + line(b.x + 22, b.y + 20, b.x + 44, b.y + 20, c.hi);
        if (p.spark) s += spark(b.x + 66, b.y + 11);
        return s + rows(b.x, b.y + 64, b.w, [0.84, 0.6, 0.74, 0.46, 0.66, 0.5, 0.7], 32, "mid", b.y + b.h);
      }
      var fs = fitAll(p.lines.map(function (l) { return l.slice(2); }), b.w, 32), lh = Math.round(fs * 1.56), y = b.y + fs;
      p.lines.forEach(function (l) {
        if (y > b.y + b.h + 6) return;
        var m = l.charAt(0), t = l.slice(2), my = y - fs * 0.34;
        if (m === "$") s += '<path class="' + c.hi + '" d="M' + (b.x + 2) + " " + n1(my - 8) + 'l9 8 -9 8"/>';
        else if (m === ">") s += '<path class="ic" d="M' + (b.x + 2) + " " + n1(my - 8) + 'l9 8 -9 8"/>';
        else if (m === "*") s += spark(b.x + 10, my);
        else if (m === "+") s += tick(b.x, my, c.hi);
        s += txt(b.x + 32, y, t, "t-code" + (m === "-" || m === "+" ? " t-dim" : ""), null, fs);
        y += lh;
      });
      return s;
    },
    check: function (b, p, c) {
      var s = "", y = b.y;
      for (var i = 0; i < 6 && y + 24 <= b.y + b.h; i++, y += 46) {
        s += rect(b.x, y, 24, 24, 6, "mid");
        if (i < 2) s += tick(b.x + 4, y + 12, c.hi);
        s += line(b.x + 42, y + 12, b.x + 42 + (b.w - 42) * [0.8, 0.62, 0.74, 0.5, 0.7, 0.6][i], y + 12, "mid");
      }
      return s;
    },
    // The steps of a run, one under the next: those done are ticked, the one
    // running is a filled dot, the rest wait.
    steps: function (b, p, c) {
      var L = p.lines, done = p.done == null ? L.length : p.done, s = "";
      var fs = fitAll(L, b.w, 44), step = Math.min(54, b.h / L.length), y = b.y + step / 2;
      L.forEach(function (l, i) {
        if (i < L.length - 1) s += line(b.x + 14, y + 14, b.x + 14, y + step - 14, "mid");
        if (i < done) s += dot(b.x + 14, y, 14, c.hi + c.wash) + tick(b.x + 6, y, c.hi);
        else if (i === done) s += dot(b.x + 14, y, 14, c.hi) + dot(b.x + 14, y, 6, c.fill);
        else s += dot(b.x + 14, y, 14, "mid");
        s += txt(b.x + 44, y + fs * 0.34, l, "t-code" + (i > done ? " t-dim" : ""), null, fs);
        y += step;
      });
      return s;
    },
    // A table, its head in the key; `messy` flags cells, `pick` puts a row
    // (counted from the head, 0) in the key.
    table: function (b, p, c) {
      var s = rect(b.x, b.y, b.w, b.h, 8, "mid"), cx = b.x + Math.round(b.w * 0.36);
      s += line(cx, b.y, cx, b.y + b.h, "lo");
      for (var y = b.y + 42, i = 0; y < b.y + b.h + 2; y += 42, i++) {
        var on = p.pick === i;
        if (y < b.y + b.h - 8) s += line(b.x, y, b.x + b.w, y, "lo");
        if (on) s += rect(b.x + 4, y - 38, b.w - 8, 34, 6, c.hi + c.wash);
        if (p.messy && (i === 2 || i === 3 || i === 5)) s += rect(i === 3 ? b.x + 5 : cx + 5, y - 37, (i === 3 ? cx - b.x : b.x + b.w - cx) - 10, 32, 5, "net fl").replace("/>", ' style="animation-delay:-' + (i * 0.2).toFixed(1) + 's"/>');
        s += line(b.x + 14, y - 21, b.x + 14 + (cx - b.x - 28) * (p.messy ? [0.7, 0.4, 0.9, 0.5, 0.75, 0.3][i % 6] : 0.7), y - 21, i === 0 || on ? c.hi : "mid");
        s += line(cx + 14, y - 21, cx + 14 + (b.x + b.w - cx - 28) * [0.8, 0.6, 0.72, 0.5, 0.66, 0.58][i % 6], y - 21, i === 0 || on ? c.hi : "mid");
      }
      return s;
    },
    form: function (b, p, c) { return formBody(b, p, c, false); },
    nav: function (b, p, c) { return formBody(b, p, c, true); },
    // A file's lines, indented by their leading spaces; `hi` lists the lines
    // in the key, and a line that opens with # is a comment.
    code: function (b, p, c) {
      var s = "";
      if (!p.lines) {
        var ind = [0, 1, 2, 2, 1, 2, 0, 1], ks = [0.5, 0.56, 0.42, 0.6, 0.36, 0.52, 0.3, 0.44];
        for (var i = 0, y = b.y + 6; i < 40 && y <= b.y + b.h; i++, y += 32) {
          var x = b.x + ind[i % 8] * 28;
          s += line(x, y, x + (b.w - ind[i % 8] * 28) * ks[i % 8], y, i % 8 === 2 ? c.hi : "mid");
        }
        return s;
      }
      var fs = fitAll(p.lines, b.w), lh = Math.round(fs * 1.56), hi = p.hi || [], yy = b.y + fs;
      p.lines.forEach(function (l, j) {
        if (yy > b.y + b.h + 6) return;
        var t = l.replace(/^ +/, ""), on = hi.indexOf(j) >= 0;
        // `bars: true`: only the lines in the key are words, the rest bars as
        // long as their letters.
        if (t && p.bars && !on) s += line(b.x + (l.length - t.length) * fs * MONO, yy - fs * 0.32, b.x + l.length * fs * MONO, yy - fs * 0.32, "mid", 5);
        else if (t) s += txt(b.x + (l.length - t.length) * fs * MONO, yy, t, "t-code" + (on ? c.tk : t.charAt(0) === "#" ? " t-dim" : ""), null, fs);
        yy += lh;
      });
      return s;
    },
    // A folder: `rows` are its entries, two leading spaces a level, a name
    // that ends in / a folder; `hi` is the entry in the key.
    tree: function (b, p, c) {
      var s = "", R = p.rows, step = Math.min(56, b.h / R.length), fs = fitAll(R.map(function (r) { return r.trim(); }), b.w, 110), y = b.y;
      var level = function (r) { return (r.length - r.replace(/^ +/, "").length) / 2; };
      R.forEach(function (r, i) {
        var name = r.trim(), d = level(r), x = b.x + d * 34, on = i === p.hi, my = y + step / 2;
        if (d > 0) {
          // A guide from the entry above at this level, or from the folder it is in.
          var j = i - 1;
          while (j > 0 && level(R[j]) > d) j--;
          var from = b.y + step * j + step / 2 + (level(R[j]) === d ? 0 : 18);
          s += '<path class="mid" d="M' + (x - 20) + " " + n1(from) + "V" + n1(my) + "H" + (x - 6) + '"/>';
        }
        s += icon(/\/$/.test(name) ? "folder" : "file", x, my - 14, 28, on ? c.hi : "ic", 2.5);
        s += txt(x + 40, my + fs * 0.34, name, "t-code" + (on ? c.tk : ""), null, fs);
        y += step;
      });
      return s;
    },
    edit: function (b, p, c) {
      var s = "", y = b.y;
      for (var i = 0; i < 5 && y + 38 <= b.y + b.h - 48; i++, y += 54) {
        s += dot(b.x + 4, y + 13, 3, "fill-mid") + dot(b.x + 4, y + 25, 3, "fill-mid");
        s += rect(b.x + 20, y, b.w - 20, 38, 9, "mid");
        s += line(b.x + 36, y + 19, b.x + 36 + (b.w - 52) * [0.6, 0.45, 0.7, 0.5, 0.62][i], y + 19, "mid");
      }
      var py = b.y + b.h - 14;
      return s + '<path class="' + c.hi + '" d="M' + (b.x + 20) + " " + py + "h18M" + (b.x + 29) + " " + (py - 9) + 'v18"/>' + line(b.x + 52, py, b.x + 52 + (b.w - 52) * 0.4, py, c.hi);
    },
    bars: function (b, p, c) {
      // `rows`: bars across, each a [label, share] with its label over it
      // (and `values`, a word at each bar's end), under the question they
      // count (`q`).
      if (p.rows) {
        var R = p.rows, V = p.values || [], y0 = b.y + askH(p.q), vw = 0, hs = ask(b, p.q);
        V.forEach(function (v) { vw = Math.max(vw, String(v).length * FS * MONO + 18); });
        var bare = !R.some(function (r) { return r[0]; }), rh = (b.y + b.h - y0) / R.length, bh = bare ? Math.min(FS + 16, rh - 24) : Math.max(16, Math.min(FS, rh - FS - 26)), full = b.w - vw;
        R.forEach(function (r, i) {
          var ty = y0 + rh * i + Math.round(FS * 0.8), by = ty + 16, w = Math.max(12, full * r[1]);
          if (!r[0]) { by = y0 + rh * i + (rh - bh) / 2; }
          hs += (r[0] ? txt(b.x, ty, r[0], "t-code") : "") + rect(b.x, by, w, bh, 6, c.hi + c.wash + " grx").replace("/>", ' style="animation-delay:' + (i * 0.1).toFixed(1) + 's"/>');
          if (V[i] != null) hs += txt(b.x + w + 16, by + bh / 2 + FS * 0.35, String(V[i]), "t-code" + c.tk);
        });
        return hs;
      }
      var s = line(b.x, b.y + b.h, b.x + b.w, b.y + b.h, "ic"), n = 4, gap = 14, bw = (b.w - gap * (n + 1)) / n;
      var hs = [0.34, 0.52, 0.7, 0.92];
      for (var i = 0; i < n; i++) {
        var h = (b.h - 12) * hs[i];
        s += rect(b.x + gap + i * (bw + gap), b.y + b.h - h, bw, h, 6, c.hi + (i === n - 1 ? c.wash : "") + " gr").replace("/>", ' style="animation-delay:' + (i * 0.1).toFixed(1) + 's"/>');
      }
      return s;
    },
    // Growth without a limit (dashed) and with one: the two rise together,
    // then the logistic curve bends under its cap. `labels` names the cap
    // and the two curves.
    "chart-s": function (b, p, c) {
      var x0 = b.x + 6, y0 = b.y + b.h, w = b.w - 12, h = b.h - 14, s = axes(b), L = p.labels || {}, top = 0.9;
      s += line(x0, y0 - h * top, x0 + w, y0 - h * top, "mid dash");
      var exp = "", logi = "";
      for (var i = 0; i <= 90; i++) {
        var t = i / 90, xx = n1(x0 + w * t), e = 0.012 * Math.exp(t * 10.5), l = top / (1 + (top / 0.012 - 1) * Math.exp(-t * 10.5));
        if (e <= 1.02) exp += (exp ? "L" : "M") + xx + " " + n1(y0 - h * Math.min(e, 1.02));
        logi += (i ? "L" : "M") + xx + " " + n1(y0 - h * l);
      }
      s += '<path class="ic dash" d="' + exp + '"/><path class="' + c.hi + '" d="' + logi + '" stroke-width="4"/>';
      if (L.cap) s += txt(x0 + w - 2, y0 - h * top - 14, L.cap, "t-cap", "end");
      if (L.a) s += txt(x0 + w * 0.33, y0 - h * 0.66, L.a, "t-cap t-dim", "end", fit(L.a, w * 0.31));
      if (L.b) s += txt(x0 + w * 0.6, y0 - h * 0.5, L.b, "t-cap" + c.tk);
      return s;
    },
    "chart-up": function (b, p, c) {
      var x0 = b.x + 8, y0 = b.y + b.h, w = b.w - 16, h = b.h - 12, s = axes(b);
      var pts = [[0, 0.12], [0.2, 0.22], [0.4, 0.3], [0.6, 0.5], [0.8, 0.66], [1, 0.9]], d = "";
      pts.forEach(function (q, i) { d += (i ? "L" : "M") + n1(x0 + w * q[0]) + " " + n1(y0 - h * q[1]); });
      s += '<path class="' + c.hi + '" d="' + d + '"/>';
      pts.forEach(function (q) { s += dot(x0 + w * q[0], y0 - h * q[1], 6, c.fill); });
      return s;
    },
    // Two things growing over the years: `labels` names them at their ends,
    // `x` the first and last year.
    growth: function (b, p, c) {
      var foot = p.x ? 38 : 0, bb = { x: b.x, y: b.y, w: b.w, h: b.h - foot }, s = axes(bb), L = p.labels || [];
      var room = L.length ? Math.max(L[0].length, (L[1] || "").length) * FS * MONO + 18 : 0;
      var x0 = bb.x + 8, y0 = bb.y + bb.h, w = bb.w - 16 - room, h = bb.h - 14;
      var fa = function (t) { return 0.03 + 0.7 * Math.pow(t, 3.2); }, fb = function (t) { return 0.05 + 0.87 * Math.pow(t, 1.5); };
      var a = "", d = "";
      for (var i = 0; i <= 40; i++) {
        var t = i / 40, xx = n1(x0 + w * t);
        a += (i ? "L" : "M") + xx + " " + n1(y0 - h * fa(t));
        d += (i ? "L" : "M") + xx + " " + n1(y0 - h * fb(t));
      }
      s += '<path class="ic" d="' + d + '"/><path class="' + c.hi + '" d="' + a + '" stroke-width="4"/>';
      [0, 0.25, 0.5, 0.75, 1].forEach(function (t) { s += dot(x0 + w * t, y0 - h * fa(t), 6, c.fill) + dot(x0 + w * t, y0 - h * fb(t), 5, "fill-mu"); });
      if (L[0]) s += txt(x0 + w + 16, y0 - h * fa(1) + 9, L[0], "t-cap" + c.tk);
      if (L[1]) s += txt(x0 + w + 16, y0 - h * fb(1) + 9, L[1], "t-cap");
      if (p.x) s += txt(x0, b.y + b.h - 2, p.x[0], "t-cap t-dim") + txt(x0 + w, b.y + b.h - 2, p.x[1], "t-cap t-dim", "end");
      return s;
    },
    // A day's load: the evening peak as it is (gray), and shaved, its
    // charging moved into the night (the key); what is cut is filled.
    // `labels` names the two curves, `x` the hours along the foot.
    peak: function (b, p, c) {
      var foot = p.x ? 38 : 0, bb = { x: b.x, y: b.y, w: b.w, h: b.h - foot }, s = "", L = p.labels || [];
      var x0 = bb.x + 8, y0 = bb.y + bb.h, w = bb.w - 16, h = bb.h - 12, un = "", sm = "", cut = "", back = [];
      for (var i = 0; i <= 96; i++) {
        var t = i / 96, xx = n1(x0 + w * t);
        var base = 0.3 - 0.1 * Math.sin((t - 0.42) * Math.PI * 2);
        var u = base + 0.5 * Math.exp(-Math.pow((t - 0.38) / 0.085, 2));
        var m = base + 0.16 * Math.exp(-Math.pow((t - 0.4) / 0.11, 2)) + 0.24 * Math.exp(-Math.pow((t - 0.76) / 0.09, 2));
        un += (i ? "L" : "M") + xx + " " + n1(y0 - h * u);
        sm += (i ? "L" : "M") + xx + " " + n1(y0 - h * m);
        if (u > m + 0.004) { cut += (cut ? "L" : "M") + xx + " " + n1(y0 - h * u); back.unshift(xx + " " + n1(y0 - h * m)); }
      }
      if (cut) s += '<path class="' + (p.key ? "area" : "fill-mid") + '" d="' + cut + "L" + back.join("L") + 'Z"/>';
      s += axes(bb) + '<path class="ic" d="' + un + '"/><path class="' + c.hi + '" d="' + sm + '" stroke-width="4"/>';
      if (L[0]) s += txt(x0 + w * 0.46, y0 - h * 0.88, L[0], "t-cap t-dim");
      if (L[1]) s += txt(x0 + w * 0.76, y0 - h * 0.64, L[1], "t-cap" + c.tk, "middle");
      (p.x || []).forEach(function (v, j, all) {
        var f = all.length > 1 ? j / (all.length - 1) : 0;
        s += txt(x0 + w * f, b.y + b.h - 2, v, "t-cap t-dim", f === 0 ? null : f === 1 ? "end" : "middle");
      });
      return s;
    },
    // A choice question: two option cards, B chosen. `a` and `b` are the
    // lines on each card.
    choice: function (b, p, c) {
      var cw = (b.w - 20) / 2, s = "", A = [p.a, p.b];
      for (var i = 0; i < 2; i++) {
        var x = b.x + i * (cw + 20), on = i === 1;
        s += rect(x, b.y, cw, b.h, 12, on ? c.hi + c.wash : "mid");
        s += txt(x + 18, b.y + 36, (cw >= 200 ? "Option " : "") + (on ? "B" : "A"), "t-cap" + (on ? c.tk : " t-dim"));
        s += line(x, b.y + 54, x + cw, b.y + 54, on ? c.hi : "mid", 2);
        if (A[i]) {
          var fs = fitAll(A[i], cw - 36);
          A[i].forEach(function (l, j) { s += txt(x + 18, b.y + 94 + j * 42, l, "t-code", null, fs); });
        } else s += rows(x + 18, b.y + 84, cw - 36, [0.8, 0.6, 0.72], 32, "mid", b.y + b.h - 56);
        s += dot(x + cw - 30, b.y + b.h - 30, 12, on ? c.hi : "mid");
        if (on) s += dot(x + cw - 30, b.y + b.h - 30, 5.5, c.fill);
      }
      return s;
    },
    // Two contents side by side, a rule between them: `left` and `right`
    // each hold a window's own fields (`body` and what it takes).
    split: function (b, p, c) {
      var w = (b.w - 36) / 2, s = line(b.x + w + 18, b.y - 8, b.x + w + 18, b.y + b.h + 8, "mid");
      [p.left, p.right].forEach(function (q, i) {
        if (!BODY[q.body]) throw new Error("hairline: no window content " + q.body);
        s += BODY[q.body]({ x: b.x + i * (w + 36), y: b.y, w: w, h: b.h }, q, c);
      });
      return s;
    },
    // A small website: a picture, three cards and a few lines.
    site: function (b, p, c) {
      var ih = Math.round(b.h * 0.4), cw = (b.w - 20) / 3, s = rect(b.x, b.y, b.w, ih, 8, c.hi + c.wash);
      s += '<path class="' + c.hi + '" d="M' + n1(b.x + b.w * 0.1) + " " + n1(b.y + ih - 12) + "l" + n1(b.w * 0.22) + " " + n1(-ih * 0.5) + "l" + n1(b.w * 0.16) + " " + n1(ih * 0.26) + "l" + n1(b.w * 0.14) + " " + n1(-ih * 0.2) + "l" + n1(b.w * 0.26) + " " + n1(ih * 0.44) + '"/>';
      for (var i = 0; i < 3; i++) s += rect(b.x + i * (cw + 10), b.y + ih + 16, cw, 34, 6, "mid");
      return s + rows(b.x, b.y + ih + 74, b.w, [0.9, 0.62, 0.78, 0.5], 26, "mid", b.y + b.h);
    },
    // One large icon and a few lines: a window that stands for a thing.
    mark: function (b, p, c) {
      if (b.w < 200) return icon(p.icon, b.x + b.w / 2 - 34, b.y + 2, 68, c.hi) + (p.spark ? spark(b.x + b.w - 14, b.y + 14) : "") + rows(b.x, b.y + 104, b.w, [0.9, 0.6, 0.76, 0.5, 0.7], 30, "mid", b.y + b.h);
      if (b.h > 220) {
        var zz = Math.min(128, Math.round(b.w * 0.46));
        return icon(p.icon, b.x + b.w / 2 - zz / 2, b.y + 14, zz, c.hi) + rows(b.x, b.y + zz + 62, b.w, [0.92, 0.62, 0.8, 0.5, 0.7, 0.58], 32, "mid", b.y + b.h);
      }
      var z = Math.min(88, b.h);
      return icon(p.icon, b.x + 2, b.y + (b.h - z) / 2, z, c.hi) + (p.spark ? spark(b.x + b.w - 14, b.y + 14) : "") + rows(b.x + z + 34, b.y + b.h / 2 - 30, b.w - z - 34, [0.92, 0.6, 0.78], 30, "mid", b.y + b.h);
    },
    // A day's load on a grid, from one morning to the next, over the load
    // without the cars (the gray ground): charging as it comes stacks on the
    // evening peak (gray line); managed, the peak is shaved and the charging
    // moved into the night's valley (the key). `labels` names the two lines,
    // in one row over the plot, `x` the hours along the foot.
    load: function (b, p, c) {
      var L = p.labels || [], foot = p.x ? FS + 16 : 0, head = L.length ? Math.round(FS * 1.5) : 0, y0 = b.y + b.h - foot, h = b.h - foot - head, s = "", r1 = b.y + FS * 0.54, x2 = b.x + 60 + (L[0] || "").length * FS * MONO + 40;
      var at = function (P) { return P.map(function (v) { return [b.x + b.w * v[0], y0 - h * v[1] / 34]; }); };
      var NET = at([[0, 18], [0.08, 8], [0.17, 3], [0.25, 2.5], [0.33, 6], [0.42, 16], [0.5, 24.3], [0.54, 25.3], [0.6, 24.3], [0.67, 22], [0.75, 20], [0.83, 18.4], [0.92, 19], [0.97, 20], [1, 18.2]]);
      var UN = at([[0, 18.2], [0.08, 8.4], [0.17, 3.5], [0.25, 3.4], [0.33, 8.5], [0.42, 20], [0.5, 30.6], [0.535, 31.8], [0.58, 31.2], [0.63, 29], [0.67, 26.2], [0.71, 23.8], [0.75, 21.4], [0.83, 18.8], [0.9, 19.2], [0.97, 20.3], [1, 18.4]]);
      var SM = at([[0, 18.6], [0.08, 8.1], [0.17, 3.1], [0.25, 2.8], [0.33, 6.8], [0.42, 16.8], [0.5, 25.5], [0.535, 26.4], [0.58, 25.9], [0.63, 24.9], [0.67, 24.1], [0.7, 23.9], [0.725, 25], [0.76, 25.7], [0.83, 25.2], [0.9, 24.4], [0.955, 22.8], [1, 18.7]]);
      s += '<path class="net" d="' + smooth(NET) + "L" + n1(b.x + b.w) + " " + n1(y0) + "L" + n1(b.x) + " " + n1(y0) + 'Z"/>';
      if (p.key) s += '<path class="area" d="' + smooth(UN) + smooth(SM.slice().reverse(), true) + 'Z"/>';
      s += line(b.x, y0, b.x + b.w, y0, "ic") + '<path class="ic" d="' + smooth(UN) + '" stroke-width="3.5"/><path class="' + c.hi + '" d="' + smooth(SM) + '" stroke-width="5"/>' +
        '<circle class="' + c.fill + ' run" r="9" cx="0" cy="0" style="offset-path:path(\'' + smooth(SM) + '\')"/>';
      if (L[0]) s += line(b.x + 6, r1, b.x + 46, r1, "ic", 3.5) + txt(b.x + 60, r1 + FS * 0.35, L[0], "t-cap");
      if (L[1]) s += line(x2, r1, x2 + 40, r1, c.hi, 5) + txt(x2 + 54, r1 + FS * 0.35, L[1], "t-cap" + c.tk);
      (p.x || []).forEach(function (v, j, all) {
        var f = all.length > 1 ? j / (all.length - 1) : 0;
        s += txt(b.x + b.w * f, b.y + b.h - 2, v, "t-cap t-dim", f === 0 ? null : f === 1 ? "end" : "middle");
      });
      return s;
    },
    // A conjoint question: two offers side by side, each a sum of money
    // (`a`, `b`: the words, as "$5") over a battery's bar with its two
    // thresholds (the band between them is what the owner gives up), one
    // offer chosen. Under the pointer the choice goes from one to the
    // other, as the owner weighs them.
    conjoint: function (b, p, c) {
      var g = 20, w = (b.w - g) / 2, s = "", A = [p.a || "", p.b || ""], T = [[0.4, 0.62], [0.26, 0.76]];
      for (var i = 0; i < 2; i++) {
        var x = b.x + i * (w + g), on = i === 1, bx = x + 22, bw = w - 44, by = b.y + b.h - 44, t = T[i];
        var inner = icon("coin", x + 20, b.y + 18, 46, "ic", 2.5) + txt(x + 78, b.y + 41 + FS * 0.35, A[i], "t-code") +
          rect(bx, by, bw, 24, 7, "mid paper") + rect(bx, by, bw * t[0], 24, 7, "net") + rect(bx + bw * t[0], by, bw * (t[1] - t[0]), 24, 0, "area") + rect(bx, by, bw, 24, 7, "mid") +
          line(bx + bw * t[0], by - 9, bx + bw * t[0], by + 24, "ic") + line(bx + bw * t[1], by - 9, bx + bw * t[1], by + 24, "ic") + dot(x + w - 30, b.y + 30, 11, "mid");
        s += rect(x, b.y, w, b.h, 14, "mid") + inner + '<g class="pk' + (on ? " now" : "") + '" style="animation-name:hl-pick2;animation-delay:' + (on ? 0 : 1.4) + 's;animation-duration:2.8s">' + rect(x, b.y, w, b.h, 14, c.hi + c.wash) + inner + dot(x + w - 30, b.y + 30, 11, c.hi + " paper") + dot(x + w - 30, b.y + 30, 5, c.fill) + "</g>";
      }
      return s;
    },
    // A Quarto document as it is written: nothing but typed text, in one
    // fixed-width face. Its first line is real (`head`, with its "#", the
    // caret after it); under it, an image's line (`![](...)`) and a chunk
    // of code between its fences of three ticks, a call with its brackets
    // over two indented `name = "value"` lines. Every other word is a short
    // bar as long as its letters, and the marks of the format are drawn as
    // marks, so the page reads as text and not as a layout. Set it in a
    // window with `file: true`; pair it with a `survey` window whose
    // `title` is the same words, typeset.
    qmd: function (b, p, c) {
      var t = p.head || "", hh = t ? Math.round(FS * 1.5) : 0, n = 9, st = (b.h - hh) / n, cw = Math.min(9, b.w / 16), x0 = b.x, s = "";
      var Y = function (i) { return n1(b.y + hh + st * (i + 0.5)); }, X = function (k) { return n1(x0 + k * cw); };
      var word = function (i, k, len, cls) { return line(x0 + k * cw, +Y(i), x0 + (k + len) * cw - 4, +Y(i), cls || "mid", 5); };
      var thin = function (d) { return '<path class="ic" d="' + d + '" stroke-width="2.5"/>'; };
      var ticks = function (i) { return thin([0, 1.2, 2.4].map(function (k) { return "M" + X(k) + " " + n1(Y(i) - 6) + "l3 9"; }).join("")); };
      var eq = function (i, k) { return thin("M" + X(k) + " " + n1(Y(i) - 3.5) + "h" + n1(cw * 1.1) + "M" + X(k) + " " + n1(+Y(i) + 3.5) + "h" + n1(cw * 1.1)); };
      var quote = function (i, k) { return thin("M" + X(k) + " " + n1(Y(i) - 8) + "v5M" + n1(+X(k) + 4) + " " + n1(Y(i) - 8) + "v5"); };
      var round = function (i, k, open) { return thin("M" + X(k) + " " + n1(Y(i) - 9) + "q" + (open ? -5 : 5) + ' 9 0 18'); };
      if (t) s += txt(b.x, b.y + FS * 0.86, t, "t-code") + line(b.x + t.length * FS * MONO + 10, b.y + 6, b.x + t.length * FS * MONO + 10, b.y + FS * 0.98, "ic caret", 4);
      // ![](picture)
      s += thin("M" + n1(+X(0) + 2) + " " + n1(Y(1) - 9) + "v11M" + n1(+X(0) + 2) + " " + n1(+Y(1) + 7) + "v.5M" + n1(+X(1.9)) + " " + n1(Y(1) - 9) + "h-5v18h5M" + n1(+X(2.4)) + " " + n1(Y(1) - 9) + "h5v18h-5") + round(1, 4.3, true) + word(1, 4.8, 7) + round(1, 11.6, false);
      // ```{r}, a call, its two arguments, and the fences closed
      s += ticks(3) + word(3, 4.4, 2);
      s += word(4, 0, 10, c.hi) + round(4, 10.9, true);
      [[4, 3], [6, 4]].forEach(function (v, k) {
        var i = 5 + k, a = 2 + v[0];
        s += word(i, 2, v[0]) + eq(i, a + 0.2) + quote(i, a + 2.1) + word(i, a + 3, v[1]) + quote(i, a + 3.2 + v[1]);
      });
      return s + round(7, 0.2, false) + ticks(8);
    },
    // A survey as it is rendered: its progress (`progress`), its `title`
    // typeset, a picture and a map side by side, two choices as cards, and
    // its Next button. What a text file cannot be: set type, pictures,
    // cards, a button. Under the pointer the answer moves between the
    // choices and the progress advances.
    // A whole survey page, for a before and after: the same two questions
    // (choices and buttons) and Next, in surveydown's old style (`old:
    // true`) or its v1.4.0 style. The old page is tinted, each question a
    // box, its choices bare dots, the chosen button and Next solid. The new
    // page is a sheet, each question a card, each choice a row the card's
    // width with the chosen one in the key, the chosen button outlined in
    // the key. On the new page the answer moves from choice to choice under
    // the pointer and the progress advances.
    sdpage: function (b, p, c) {
      var old = !!p.old, s = "", x = b.x, w = b.w, g = 18, nb = 46, pd = 20, pick = 1;
      if (old) s += rect(b.x - 24.5, b.y - 22.5, b.w + 49, b.h + 45, 16, "tint") + rect(b.x - 24.5, b.y - 22.5, b.w + 49, 24, 0, "tint");
      s += line(x, b.y + 3, x + w, b.y + 3, "lo", old ? 8 : 5);
      s += old ? line(x, b.y + 3, x + w * 0.45, b.y + 3, "ic", 8) : '<g class="adv">' + line(x, b.y + 3, x + w * 0.45, b.y + 3, c.hi, 5) + "</g>";
      var y = b.y + 26, room = b.h - 26 - nb - 2 * g, h1 = room * 0.6, h2 = room - h1;
      var box = old ? "mid paper" : "mid", q = function (yy, k) { return line(x + pd, yy, x + pd + (w - 2 * pd) * k, yy, old ? "mid" : "ic", 6); };
      // Choices: three, the second chosen.
      s += rect(x, y, w, h1, old ? 6 : 14, box) + q(y + pd + 4, 0.52);
      var oy = y + pd + 24, oh = (h1 - pd - 24 - 12) / 3;
      for (var i = 0; i < 3; i++) {
        var cy = oy + oh * (i + 0.5), ks = [0.42, 0.3, 0.36][i];
        if (old) s += dot(x + pd + 9, cy, 7, i === pick ? "ic" : "mid") + (i === pick ? dot(x + pd + 9, cy, 3.5, "fill-mu") : "") + line(x + pd + 26, cy, x + pd + 26 + (w - 2 * pd) * ks * 0.8, cy, "mid", 4);
        else {
          var delay = ' style="animation-delay:' + (((i - pick + 3) % 3) * 1.2).toFixed(1) + 's;animation-duration:3.6s"', rh = oh - 7, rx = x + pd - 8, rw = w - 2 * pd + 16;
          var bar = function (k) { return line(x + pd + 34, cy, x + pd + 34 + (w - 2 * pd - 50) * ks, cy, k ? c.hi : "mid", 4); };
          s += dot(x + pd + 10, cy, 9, "mid") + bar(false);
          s += '<g class="pk' + (i === pick ? " now" : "") + '"' + delay + ">" + rect(rx, cy - rh / 2, rw, rh, 9, c.hi + c.wash) + dot(x + pd + 10, cy, 9, c.hi) + dot(x + pd + 10, cy, 4, c.fill) + bar(true) + "</g>";
        }
      }
      // Buttons: one block of four, the third chosen.
      y += h1 + g;
      s += rect(x, y, w, h2, old ? 6 : 14, box) + q(y + pd + 4, 0.4);
      var bw = (w - 2 * pd) * 0.8, bx = x + (w - bw) / 2, by = y + pd + 24, bhh = h2 - pd - 24 - pd * 0.8, sw = bw / 4;
      s += rect(bx, by, bw, bhh, old ? 4 : 8, old ? "ic" : "mid");
      for (var j = 1; j < 4; j++) s += line(bx + j * sw, by, bx + j * sw, by + bhh, old ? "ic" : "mid");
      s += old ? rect(bx + 2 * sw, by, sw, bhh, 0, "fill-mu") : rect(bx + 2 * sw, by, sw, bhh, 6, c.hi + c.wash);
      for (var j = 0; j < 4; j++) s += line(bx + sw * (j + 0.3), by + bhh / 2, bx + sw * (j + 0.7), by + bhh / 2, old ? (j === 2 ? "lo" : "ic") : j === 2 ? c.hi : "mid", 4);
      // Next.
      var ny = b.y + b.h - nb, nw = 124, nx = x + (w - nw) / 2;
      if (old) s += rect(nx, ny, nw, nb, 6, "fill-mu") + '<path class="lo" d="M' + (nx + nw / 2 - 4) + " " + (ny + nb / 2 - 9) + 'l9 9 -9 9"/>';
      else s += rect(nx, ny, nw, nb, 12, c.hi + c.wash) + '<path class="' + c.hi + '" d="M' + (nx + nw / 2 - 4) + " " + (ny + nb / 2 - 9) + 'l9 9 -9 9"/>';
      return s;
    },
    survey: function (b, p, c) {
      var s = "", y = b.y, g = 16, mw = (b.w - g) / 2, bh = FS + 32, nt = p.next || "Next", nw = Math.round(nt.length * FS * MONO + 52);
      if (p.progress) { s += line(b.x, y + 4, b.x + b.w, y + 4, "lo", 6) + '<g class="adv">' + line(b.x, y + 4, b.x + b.w * p.progress, y + 4, c.hi, 6) + "</g>"; y += 30; }
      if (p.title) { s += '<text class="t-set" x="' + n1(b.x - 2) + '" y="' + n1(y + 50) + '">' + esc(p.title) + "</text>"; y += 76; }
      var by = b.y + b.h - bh, ch = 42, cardsH = 2 * ch + 12, mh = Math.max(60, by - 18 - cardsH - 16 - y), my = y;
      // A picture: a sun over a hill.
      s += rect(b.x, my, mw, mh, 12, "glass") + dot(b.x + mw * 0.7, my + mh * 0.32, mh * 0.12, c.hi) + '<path class="' + c.hi + '" d="M' + n1(b.x + 12) + " " + n1(my + mh - 14) + "C" + n1(b.x + mw * 0.3) + " " + n1(my + mh * 0.3) + " " + n1(b.x + mw * 0.5) + " " + n1(my + mh * 0.3) + " " + n1(b.x + mw - 12) + " " + n1(my + mh - 22) + '"/>';
      // A map: two roads, and a pin.
      var mx = b.x + mw + g, px = mx + mw * 0.56, py = my + mh * 0.5;
      s += rect(mx, my, mw, mh, 12, "glass") + '<path class="mid" d="M' + n1(mx + 4) + " " + n1(my + mh * 0.68) + "C" + n1(mx + mw * 0.4) + " " + n1(my + mh * 0.4) + " " + n1(mx + mw * 0.6) + " " + n1(my + mh * 0.9) + " " + n1(mx + mw - 4) + " " + n1(my + mh * 0.56) + "M" + n1(mx + mw * 0.28) + " " + n1(my + 4) + "C" + n1(mx + mw * 0.2) + " " + n1(my + mh * 0.5) + " " + n1(mx + mw * 0.42) + " " + n1(my + mh * 0.6) + " " + n1(mx + mw * 0.36) + " " + n1(my + mh - 4) + '"/>' +
        '<path class="' + c.hi + " paper" + '" d="M' + n1(px) + " " + n1(py + 20) + "C" + n1(px - 22) + " " + n1(py - 4) + " " + n1(px - 15) + " " + n1(py - 26) + " " + n1(px) + " " + n1(py - 26) + "C" + n1(px + 15) + " " + n1(py - 26) + " " + n1(px + 22) + " " + n1(py - 4) + " " + n1(px) + " " + n1(py + 20) + 'Z"/>' + dot(px, py - 9, 5, c.fill);
      y = my + mh + 16 + ch / 2;
      for (var i = 0; i < 2; i++, y += ch + 12) {
        var bar = line(b.x + 44, y, b.x + 44 + (b.w - 66) * [0.6, 0.46][i], y, "mid", 4);
        s += rect(b.x, y - ch / 2, b.w, ch, 12, "mid") + dot(b.x + 22, y, 9, "mid") + bar +
          '<g class="pk' + (i === 0 ? " now" : "") + '" style="animation-name:hl-pick2;animation-delay:' + (i * 1.4).toFixed(1) + 's;animation-duration:2.8s">' + rect(b.x, y - ch / 2, b.w, ch, 12, c.hi + c.wash) + dot(b.x + 22, y, 9, c.hi) + dot(b.x + 22, y, 4, c.fill) + bar.replace('class="mid"', 'class="' + c.hi + '"') + "</g>";
      }
      return s + rect(b.x + b.w - nw, by, nw, bh, 20, c.hi + c.wash) + txt(b.x + b.w - nw / 2, by + bh / 2 + FS * 0.35, nt, "t-btn" + c.tk, "middle");
    },
    // What holds other parts: Claude's mark and a `title` at its head (or
    // nothing, for an app that is not an agent), the rest left clear for
    // the parts set on it.
    host: function (b, p, c) {
      if (!p.title) return "";
      var fs = Math.round(FS * 1.18);
      return '<g transform="translate(' + n1(b.x + 20) + " " + n1(b.y + fs * 0.5) + ') scale(1.9)"><g class="tw">' + spark(0, 0) + "</g></g>" + txt(b.x + 54, b.y + fs * 0.86, p.title, "t-code" + c.tk, null, fs);
    },
    // An agent's session: what was asked (the command `cmd` in a chip, or a
    // bar), then what the agent said and the steps it did, each ticked.
    session: function (b, p, c) {
      var t = p.cmd, fs = FS, ch = Math.round(fs * 1.6), y = b.y + ch / 2, x = b.x + 30, s = '<path class="ic" d="M' + b.x + " " + n1(y - 10) + 'l11 10 -11 10"/>';
      if (t) {
        var cw = t.length * fs * MONO + 28;
        s += rect(x, y - ch / 2, cw, ch, 12, c.hi + c.wash) + txt(x + 14, y + fs * 0.35, t, "t-code" + c.tk, null, fs) + line(x + cw + 14, y - ch / 2 + 10, x + cw + 14, y + ch / 2 - 10, "ic caret");
      } else s += line(x, y, x + (b.w - 30) * 0.5, y, c.hi, 5) + line(x + (b.w - 30) * 0.5 + 16, y - 14, x + (b.w - 30) * 0.5 + 16, y + 14, "ic caret");
      var ks = [0.62, 0.8, 0.52, 0.7, 0.46, 0.66], n = Math.max(1, Math.floor((b.h - ch - 26) / 42)), step = n > 1 ? (b.h - ch - 40) / (n - 1) : 0;
      for (var i = 0, yy = y + ch / 2 + 36; i < n; i++, yy += step) s += '<g class="st" style="animation-delay:' + (0.2 + i * 0.32).toFixed(2) + 's">' + (i % 4 === 0 ? spark(b.x + 11, yy) : tick(b.x, yy, c.hi)) + line(b.x + 38, yy, b.x + 38 + (b.w - 38) * ks[i % 6], yy, "mid") + "</g>";
      return s;
    },
    // What is typed to an agent: a command (`cmd`), which shows there as a
    // chip, and the caret after it. With `hot` the command is in the image's
    // color though its window is not the key: the one accent allowed
    // outside the key part, for a name the key part carries too.
    prompt: function (b, p, c) {
      var on = p.key || p.hot;
      var t = p.cmd, fs = Math.max(FLOOR, Math.min(48, Math.floor((b.w - 100) / (t.length * MONO)))), cw = t.length * fs * MONO + 36, ch = Math.round(fs * 1.8), y = b.y + b.h / 2, x = b.x + 40;
      return '<path class="ic" d="M' + (b.x + 4) + " " + n1(y - 12) + 'l13 12 -13 12" stroke-width="4"/>' + rect(x, y - ch / 2, cw, ch, 14, on ? "hi wash" : "glass") +
        txt(x + 18, y + fs * 0.35, t, "t-code" + (on ? " t-k" : ""), null, fs) + line(x + cw + 18, y - ch / 2 + 12, x + cw + 18, y + ch / 2 - 12, "ic caret", 4);
    },
    // A question answered in a word: its question (`q`, or a bar), a field
    // holding what was typed (`value`, or a bar) with the caret after it,
    // and the Next button.
    input: function (b, p, c) {
      var s = "", top = b.y, fh = 58, fy = top + 46, bh = 44, nw = bh + 24, by = b.y + b.h - bh, tx = b.x + 18, ty = fy + fh / 2, end;
      s += p.q ? txt(b.x, top + 24, p.q, "t-code", null, fit(p.q, b.w)) : line(b.x, top + 12, b.x + b.w * 0.7, top + 12, "ic", 7);
      s += rect(b.x, fy, b.w, fh, 12, c.hi + c.wash);
      if (p.value) {
        var fs = fit(p.value, b.w - 60);
        s += txt(tx, ty + fs * 0.35, p.value, "t-code", null, fs);
        end = tx + p.value.length * fs * MONO + 8;
      } else {
        end = tx + (b.w - 36) * 0.5;
        s += line(tx, ty, end, ty, "mid", 5);
        end += 14;
      }
      s += line(end, ty - 16, end, ty + 16, "ic caret", 4);
      return s + rect(b.x + b.w - nw, by, nw, bh, 14, c.hi + c.wash) + '<path class="' + c.hi + '" d="M' + n1(b.x + b.w - nw / 2 - 4) + " " + n1(by + bh / 2 - 8) + 'l8 8 -8 8"/>';
    },
    // Questions and answers, as a page of them shows them: a row for each
    // question with its chevron, one open (`open`, counted from 0) with
    // its answer as bars under it. `q` is the open question's words; the
    // others are bars.
    accordion: function (b, p, c) {
      var n = p.n || 4, o = p.open == null ? 0 : p.open, rh = FS + 34, ah = 3 * 30 + 16, g = 14, s = "", y = b.y;
      for (var i = 0; i < n; i++) {
        var on = i === o, h = on ? rh + ah : rh, m = y + rh / 2;
        if (y + h > b.y + b.h + 2) break;
        s += rect(b.x, y, b.w, h, 14, on ? c.hi + c.wash : "mid");
        s += on && p.q ? txt(b.x + 26, m + FS * 0.35, p.q, "t-code" + c.tk, null, fit(p.q, b.w - 110)) : line(b.x + 26, m, b.x + 26 + (b.w - 130) * [0.62, 0.48, 0.7, 0.54][i % 4], m, on ? c.hi : "ic", 6);
        s += '<path class="' + (on ? c.hi : "ic") + '" d="' + (on ? "M" + (b.x + b.w - 54) + " " + (m + 7) + "l14 -14 14 14" : "M" + (b.x + b.w - 54) + " " + (m - 7) + "l14 14 14 -14") + '" stroke-width="4"/>';
        if (on) [0.84, 0.7, 0.46].forEach(function (k, j) { var yy = y + rh + 14 + j * 30; s += line(b.x + 26, yy, b.x + 26 + (b.w - 52) * k, yy, "mid", 5); });
        y += h + g;
      }
      return s;
    },
    // RStudio's window, its four panes: the editor (code) over the console
    // (a prompt) at the left, the environment (rows) over the files (rows,
    // each led by a small sheet) at the right; each pane's tab a short bar,
    // the editor's the open file's name where `doc` gives it.
    ide: function (b, p, c) {
      var s = "", g = 18, lw = Math.round((b.w - g) * 0.58), rx = b.x + lw + g, rw = b.w - lw - g, eh = Math.round((b.h - g) * 0.6), lh = Math.round((b.h - g) * 0.45);
      var pane = function (x, y, w, h, t) { var hh = t ? FS + 26 : 40; return rect(x, y, w, h, 10, "mid") + (t ? txt(x + 18, y + hh / 2 + FS * 0.35, t, "t-code") : line(x + 16, y + 20, x + 16 + Math.min(90, w * 0.3), y + 20, "ic", 5)) + line(x, y + hh, x + w, y + hh, "lo", 2); };
      s += pane(b.x, b.y, lw, eh, p.doc);
      var ey = p.doc ? FS + 52 : 66;
      [0.5, 0.72, 0.38, 0.62, 0.46].forEach(function (k, i) { var y = b.y + ey + i * 30; if (y < b.y + eh - 14) s += line(b.x + 20 + (i % 3 === 1 ? 28 : 0), y, b.x + 20 + (lw - 60) * k, y, "mid", 5); });
      var cy = b.y + eh + g;
      s += pane(b.x, cy, lw, b.h - eh - g) + '<path class="ic" d="M' + (b.x + 20) + " " + (cy + 62) + 'l9 8 -9 8" stroke-width="3"/>' + line(b.x + 44, cy + 70, b.x + 44 + (lw - 80) * 0.4, cy + 70, "mid", 5);
      s += pane(rx, b.y, rw, lh);
      [0.7, 0.5, 0.62].forEach(function (k, i) { var y = b.y + 66 + i * 30; if (y < b.y + lh - 14) s += line(rx + 20, y, rx + 20 + (rw - 40) * k, y, "mid", 5); });
      var fy = b.y + lh + g;
      s += pane(rx, fy, rw, b.h - lh - g);
      [0.56, 0.42, 0.64, 0.5].forEach(function (k, i) { var y = fy + 66 + i * 30; if (y < b.y + b.h - 14) s += rect(rx + 18, y - 9, 14, 18, 3, "ic") + line(rx + 44, y, rx + 44 + (rw - 64) * k, y, "mid", 5); });
      return s;
    },
    // A Shiny gadget as RStudio opens it (miniUI): a toolbar with Cancel at
    // the left, the gadget's title in the middle and Done at the right; under
    // it a field's label, the field with the caret in it, a line of help and
    // the button that does the work. Each of `cancel`, `title`, `done`,
    // `value` (what is typed in the field) and `button` is a word where it is
    // given and a bar where it is not, so a banner names only a few. Under
    // the pointer the caret blinks.
    gadget: function (b, p, c) {
      var s = "", x = b.x, w = b.w, big = FLOOR === MIN, bh = big ? FS + 22 : 48, th = bh + 18, y = b.y;
      var bw = function (t, min) { return t ? Math.round(t.length * FS * MONO + 44) : min; };
      var btn = function (bx, by, wd, on, t) { return rect(bx, by, wd, bh, 10, on ? c.hi + c.wash : "ic") + (t ? txt(bx + wd / 2, by + bh / 2 + FS * 0.35, t, "t-btn" + (on ? c.tk : ""), "middle") : line(bx + wd * 0.28, by + bh / 2, bx + wd * 0.72, by + bh / 2, on ? c.hi : "ic", 5)); };
      var cw = bw(p.cancel, Math.round(w * 0.2)), dw = bw(p.done, Math.round(w * 0.2)), mid = x + cw + (w - cw - dw) / 2;
      s += btn(x, y + (th - bh) / 2, cw, false, p.cancel) + btn(x + w - dw, y + (th - bh) / 2, dw, true, p.done);
      s += p.title ? txt(mid, y + th / 2 + FS * 0.35, p.title, "t-btn", "middle") : line(mid - w * 0.17, y + th / 2, mid + w * 0.17, y + th / 2, "ic", 8);
      s += line(b.x - 26, y + th + 14, b.x + w + 26, y + th + 14, "mid", 2);
      var fh = big ? FS + 26 : 64, room = b.y + b.h - (y + th + 14), gap = (room - 12 - fh - 8 - bh) / 4, ly = y + th + 14 + gap + 6;
      s += line(x, ly, x + w * 0.24, ly, "ic", 7);
      var fy = ly + 6 + gap, tx = x + 22, ty = fy + fh / 2, end = p.value ? tx + p.value.length * FS * MONO + 10 : tx + w * 0.5 + 16;
      s += rect(x, fy, w, fh, 12, c.hi) + (p.value ? txt(tx, ty + FS * 0.35, p.value, "t-code") : line(tx, ty, tx + w * 0.5, ty, "mid", 5)) + line(end, ty - 18, end, ty + 18, "ic caret", 4);
      var hy = fy + fh + gap + 4;
      s += line(x, hy, x + w * 0.66, hy, "mid", 4);
      return s + btn(x, b.y + b.h - bh, bw(p.button, Math.round(w * 0.34)), true, p.button);
    },
    // A YAML file as it is written: nothing but typed text, in one
    // fixed-width face. Its first line is real (`head`: a question's name
    // and its colon); under it the question's fields, each a name, a colon
    // and a value, the type's in the key, and its options as a list. Every
    // other word is a short bar as long as its letters. Set it in a window
    // with `file: true`, and pair it with the question it defines.
    yml: function (b, p, c) {
      var t = p.head || "", hh = t ? Math.round(FS * 1.5) : 0, n = 7, st = (b.h - hh) / n, cw = Math.min(9, b.w / 16), x0 = b.x, s = "";
      var Y = function (i) { return b.y + hh + st * (i + 0.5); };
      var word = function (i, k, len, cls) { return line(x0 + k * cw, Y(i), x0 + (k + len) * cw - 4, Y(i), cls || "mid", 5); };
      var thin = function (d) { return '<path class="ic" d="' + d + '" stroke-width="2.5"/>'; };
      var colon = function (i, k) { return dot(x0 + k * cw + 2, Y(i) - 5, 2.4, "fill-mu") + dot(x0 + k * cw + 2, Y(i) + 5, 2.4, "fill-mu"); };
      var quote = function (i, k) { return thin("M" + n1(x0 + k * cw) + " " + n1(Y(i) - 8) + "v5M" + n1(x0 + k * cw + 4) + " " + n1(Y(i) - 8) + "v5"); };
      var dash = function (i, k) { return thin("M" + n1(x0 + k * cw) + " " + n1(Y(i)) + "h" + n1(cw * 1.2)); };
      if (t) s += txt(b.x, b.y + FS * 0.86, t, "t-code");
      // type: mc
      s += word(0, 2, 4) + colon(0, 6.4) + word(0, 7.8, 2, c.hi);
      // label: "…"
      s += word(1, 2, 5) + colon(1, 7.4) + quote(1, 8.8) + word(1, 9.8, 9) + quote(1, 19.1);
      // options: and three items
      s += word(2, 2, 7) + colon(2, 9.4);
      [6, 5, 7].forEach(function (len, k) { s += dash(3 + k, 4) + word(3 + k, 6.4, len); });
      return s;
    },
    // A question that shows another: its two choices (the first the one
    // that shows it), and under them the question it shows, standing in a
    // dashed place while hidden. Under the pointer the answer moves between
    // the two choices, and the second question comes and goes with it.
    reveal: function (b, p, c) {
      // With words: the question (`q`), its choices (`options`), the one
      // that shows the next question (`on`, the last unless given), and the
      // question it shows (`then`, with an answer typed, `value`).
      if (p.options) {
        var O = p.options, n = O.length, on = p.on == null ? n - 1 : p.on, pick = p.pick == null ? on : p.pick, rh = FS + 18, yy = b.y + askH(p.q), w = "";
        w += ask(b, p.q);
        O.forEach(function (o, i) {
          var row = function (k) { return rect(b.x, yy, b.w, rh, 12, k ? c.hi + c.wash : "mid") + dot(b.x + 30, yy + rh / 2, 11, k ? c.hi : "mid") + (k ? dot(b.x + 30, yy + rh / 2, 5, c.fill) : "") + txt(b.x + 58, yy + rh / 2 + FS * 0.35, o, "t-code" + (k ? c.tk : "")); };
          w += row(false) + '<g class="pk' + (i === pick ? " now" : "") + '"' + cycle(i, pick, n) + ">" + row(true) + "</g>";
          yy += rh + 10;
        });
        var qy = yy + 14, qh = b.y + b.h - qy, fy = qy + 34 + FS, fh = FS + 26;
        w += rect(b.x, qy, b.w, qh, 14, "mid dash");
        var shown = rect(b.x, qy, b.w, qh, 14, "sil") + (p.then === true ? line(b.x + 24, qy + 34, b.x + 24 + (b.w - 48) * 0.56, qy + 34, "ic", 6) : txt(b.x + 24, qy + 24 + Math.round(FS * 0.8), p.then, "t-code", null, fit(p.then, b.w - 48))) +
          rect(b.x + 24, fy, b.w - 48, fh, 10, "mid") + (p.value ? txt(b.x + 44, fy + fh / 2 + FS * 0.35, p.value, "t-code") + line(b.x + 52 + p.value.length * FS * MONO, fy + 14, b.x + 52 + p.value.length * FS * MONO, fy + fh - 14, "ic caret", 4) : "");
        return w + '<g class="pk' + (on === pick ? " now" : "") + '"' + cycle(on, pick, n) + ">" + shown + "</g>";
      }
      var s = "", top = b.y, ch = 48, g = 14, y = top + 54;
      var timing = function (i) { return ' style="animation-name:hl-pick2;animation-delay:' + (i * 1.4).toFixed(1) + 's;animation-duration:2.8s"'; };
      s += line(b.x, top + 12, b.x + b.w * 0.62, top + 12, "ic", 7);
      for (var i = 0; i < 2; i++, y += ch + g) {
        var bar = line(b.x + 48, y + ch / 2, b.x + 48 + (b.w - 80) * [0.34, 0.26][i], y + ch / 2, "mid", 4);
        s += rect(b.x, y, b.w, ch, 12, "mid") + dot(b.x + 24, y + ch / 2, 9, "mid") + bar;
        s += '<g class="pk' + (i === 0 ? " now" : "") + '"' + timing(i) + ">" + rect(b.x, y, b.w, ch, 12, c.hi + c.wash) + dot(b.x + 24, y + ch / 2, 9, c.hi) + dot(b.x + 24, y + ch / 2, 4, c.fill) + bar.replace('class="mid"', 'class="' + c.hi + '"') + "</g>";
      }
      var qy = y + 12, qh = b.y + b.h - qy;
      s += rect(b.x, qy, b.w, qh, 14, "mid dash");
      return s + '<g class="pk now"' + timing(0) + ">" + rect(b.x, qy, b.w, qh, 14, "sil") + line(b.x + 22, qy + 32, b.x + 22 + (b.w - 44) * 0.56, qy + 32, "ic", 6) +
        rect(b.x + 22, qy + 58, b.w - 44, Math.max(24, Math.min(52, qh - 80)), 10, "mid") + "</g>";
    },
    // The same choices in another order for each respondent: a row of
    // joined buttons for each (`rows`, each an order of the indices of
    // `icons`, or of `words`, or of both, each choice its icon over its
    // word), the first icon in the key so that its place can be
    // followed. Under the pointer every row takes the next row's order.
    shuffle: function (b, p, c) {
      var I = p.words || p.icons, R = p.rows, n = I.length, m = R.length, g = 22, rh = (b.h - g * (m - 1)) / m, bw = b.w / n, s = "";
      R.forEach(function (ord, r) {
        var y = b.y + r * (rh + g), nxt = R[(r + 1) % m], z = Math.min(rh - 26, bw - 34, 72);
        s += rect(b.x, y, b.w, rh, 14, "mid");
        for (var k = 1; k < n; k++) s += line(b.x + k * bw, y, b.x + k * bw, y + rh, "mid");
        ord.forEach(function (ic, pos) {
          var x = b.x + pos * bw + bw / 2 - z / 2;
          var both = p.words && p.icons, zz = Math.min(rh - FS - 54, bw - 60, 76), top = y + (rh - zz - 14 - FS) / 2;
          if (both) { s += '<g data-ot="' + n1((nxt.indexOf(ic) - pos) * bw) + ',0">' + icon(p.icons[ic], b.x + pos * bw + bw / 2 - zz / 2, top, zz, ic === 0 ? c.hi : "ic") + txt(b.x + pos * bw + bw / 2, top + zz + 14 + FS * 0.8, p.words[ic], "t-code" + (ic === 0 ? c.tk : ""), "middle") + "</g>"; return; }
          s += '<g data-ot="' + n1((nxt.indexOf(ic) - pos) * bw) + ',0">' + (p.words ? txt(b.x + pos * bw + bw / 2, y + rh / 2 + FS * 0.35, I[ic], "t-code" + (ic === 0 ? c.tk : ""), "middle") : icon(I[ic], x, y + (rh - z) / 2, z, ic === 0 ? c.hi : "ic")) + "</g>";
        });
      });
      return s;
    },
    // A question built from an answer: the first question's two choices,
    // each a picture (`icons`), and under them the second question, which
    // carries the chosen picture in its words. Under the pointer the answer
    // moves between the two and the second question follows it.
    reactive: function (b, p, c) {
      // With words: the first question (`q`), its two choices (`icons` and
      // `words`), and the second question, one line for each choice
      // (`then`), its changing word (`swap`) in the key, over its answers
      // (`answers`).
      if (p.words) {
        var Iw = p.icons || ["dog", "cat"], Wd = p.words, T = p.then, S = p.swap || [], A = p.answers || ["Yes", "No"], w = ask(b, p.q), y0 = b.y + askH(p.q), gg = 20, cw2 = (b.w - gg) / 2, chh = 168, zz = 72;
        var tm = function (i) { return ' style="animation-name:hl-pick2;animation-delay:' + (i * 1.4).toFixed(1) + 's;animation-duration:2.8s"'; };
        for (var i2 = 0; i2 < 2; i2++) {
          var xx = b.x + i2 * (cw2 + gg);
          var card = function (k) { return rect(xx, y0, cw2, chh, 14, k ? c.hi + c.wash : "mid") + icon(Iw[i2], xx + cw2 / 2 - zz / 2, y0 + 18, zz, k ? c.hi : "ic") + txt(xx + cw2 / 2, y0 + chh - 26, Wd[i2], "t-code" + (k ? c.tk : ""), "middle"); };
          w += card(false) + '<g class="pk' + (i2 === 0 ? " now" : "") + '"' + tm(i2) + ">" + card(true) + "</g>";
        }
        var qy2 = y0 + chh + 26, qh2 = b.y + b.h - qy2, ly = qy2 + 24 + Math.round(FS * 0.8);
        w += rect(b.x, qy2, b.w, qh2, 14, "sil");
        for (var j2 = 0; j2 < 2; j2++) w += '<g class="pk' + (j2 === 0 ? " now" : "") + '"' + tm(j2) + ">" + said(b.x + 24, ly, T[j2], S[j2], "t-code") + "</g>";
        A.forEach(function (a, k) {
          var ry = ly + 36 + FS * 0.5 + k * (FS + 22);
          if (ry > qy2 + qh2 - 20) return;
          w += dot(b.x + 38, ry, 12, "mid") + (a ? txt(b.x + 66, ry + FS * 0.35, a, "t-code") : line(b.x + 66, ry, b.x + 66 + (b.w - 100) * [0.36, 0.28][k % 2], ry, "mid", 5));
        });
        return w;
      }
      var I = p.icons || ["dog", "cat"], s = "", top = b.y, g = 18, cw = (b.w - g) / 2, ch = Math.round(Math.min(150, b.h * 0.42)), z = Math.min(ch - 40, 84);
      var timing = function (i) { return ' style="animation-name:hl-pick2;animation-delay:' + (i * 1.4).toFixed(1) + 's;animation-duration:2.8s"'; };
      for (var i = 0; i < 2; i++) {
        var x = b.x + i * (cw + g);
        s += rect(x, top, cw, ch, 14, "mid") + icon(I[i], x + cw / 2 - z / 2, top + (ch - z) / 2, z, "ic");
        s += '<g class="pk' + (i === 0 ? " now" : "") + '"' + timing(i) + ">" + rect(x, top, cw, ch, 14, c.hi + c.wash) + icon(I[i], x + cw / 2 - z / 2, top + (ch - z) / 2, z, c.hi) + "</g>";
      }
      var qy = top + ch + 28, qh = b.y + b.h - qy, cz = 64, mid = qy + 48, lx = b.x + 24, lw = Math.round(b.w * 0.2), chx = lx + lw + 18;
      s += rect(b.x, qy, b.w, qh, 14, "sil") + line(lx, mid, lx + lw, mid, "ic", 6) + rect(chx, mid - cz / 2, cz + 16, cz, 14, c.hi + c.wash);
      for (var j = 0; j < 2; j++) s += '<g class="pk' + (j === 0 ? " now" : "") + '"' + timing(j) + ">" + icon(I[j], chx + 14, mid - (cz - 12) / 2, cz - 12, c.hi) + "</g>";
      s += line(chx + cz + 34, mid, b.x + b.w - 24, mid, "ic", 6);
      for (var k = 0; k < 2; k++) {
        var ry = mid + 56 + k * 44;
        if (ry > qy + qh - 18) break;
        s += dot(b.x + 36, ry, 11, "mid") + line(b.x + 62, ry, b.x + 62 + (b.w - 90) * [0.4, 0.32][k], ry, "mid", 4);
      }
      return s;
    },
    // A dropdown: its field, holding the choice (`icon` and a bar, or a
    // bar), and its arrow; `open` lays its list out under it (`n` entries,
    // `pick` the one in the key). Under the pointer the pick moves down the
    // list.
    select: function (b, p, c) {
      // With words: its question (`q`), the choices (`items`) laid out under
      // the field, the chosen one (`pick`) in the field and marked in the
      // list.
      if (p.items) {
        var It = p.items, pk2 = p.pick == null ? 1 : p.pick, y1 = b.y + askH(p.q), fh2 = FS + 28, w = ask(b, p.q);
        w += rect(b.x, y1, b.w, fh2, 12, c.hi) + txt(b.x + 22, y1 + fh2 / 2 + FS * 0.35, It[pk2], "t-code" + c.tk) + icon("chevron-down", b.x + b.w - 50, y1 + fh2 / 2 - 15, 30, c.hi, 2.5);
        var ly2 = y1 + fh2 + 10, lh2 = Math.min(FS + 24, (b.y + b.h - ly2 - 12) / It.length);
        w += rect(b.x, ly2, b.w, lh2 * It.length + 12, 12, "sil");
        It.forEach(function (t, i) {
          var yy = ly2 + 6 + i * lh2, on = i === pk2;
          if (on) w += rect(b.x + 6, yy + 3, b.w - 12, lh2 - 6, 8, c.hi + c.wash);
          // `bars: true`: the list as bars, the chosen one's word in the field.
          if (p.bars) w += line(b.x + 22, yy + lh2 / 2, b.x + 22 + (b.w - 60) * [0.46, 0.62, 0.38, 0.54, 0.5][i % 5], yy + lh2 / 2, on ? c.hi : "mid", 5);
          else w += txt(b.x + 22, yy + lh2 / 2 + FS * 0.35, t, "t-code" + (on ? c.tk : " t-dim"));
        });
        return w;
      }
      var fh = 60, m = b.y + fh / 2, tx = b.x + 20, s = rect(b.x, b.y, b.w, fh, 12, p.open ? c.hi : "mid");
      if (p.icon) { s += icon(p.icon, tx, m - 21, 42, p.open ? "ic" : c.hi, 2.5); tx += 58; }
      s += line(tx, m, tx + (b.x + b.w - 72 - tx) * 0.7, m, "ic", 5) + icon("chevron-down", b.x + b.w - 52, m - 16, 32, "ic", 2.5);
      if (!p.open) return s;
      var n = p.n || 4, ly = b.y + fh + 10, lh = Math.min(54, (b.y + b.h - ly - 12) / n), pick = p.pick == null ? 1 : p.pick;
      s += rect(b.x, ly, b.w, lh * n + 12, 12, "sil");
      for (var i = 0; i < n; i++) {
        var y = ly + 6 + i * lh, bar = line(b.x + 24, y + lh / 2, b.x + 24 + (b.w - 64) * [0.5, 0.64, 0.42, 0.56, 0.48][i % 5], y + lh / 2, "mid", 4);
        var delay = ' style="animation-delay:' + (((i - pick + n) % n) * 1.2).toFixed(1) + "s;animation-duration:" + (n * 1.2).toFixed(1) + 's"';
        s += bar + '<g class="pk' + (i === pick ? " now" : "") + '"' + delay + ">" + rect(b.x + 6, y + 3, b.w - 12, lh - 6, 8, c.hi + c.wash) + bar.replace('class="mid"', 'class="' + c.hi + '"') + "</g>";
      }
      return s;
    },
    // A conjoint question: offers side by side (`icons`, a fruit for each,
    // and `prices`), each with two more attributes as bars, one chosen. As
    // buttons, each offer is a card that is pressed; as a table (`table:
    // true`), the offers are columns, a row for each attribute, over a row
    // of buttons. Under the pointer the choice moves from offer to offer.
    offers: function (b, p, c) {
      if (p.cells) return offerWords(b, p, c);
      var I = p.icons || ["apple", "apple", "apple"], P = p.prices || [], n = I.length, g = 18, s = "", pick = p.pick == null ? 1 : p.pick;
      var dl = function (i) { return ' style="animation-delay:' + (((i - pick + n) % n) * 1.2).toFixed(1) + "s;animation-duration:" + (n * 1.2).toFixed(1) + 's"'; };
      var pk = function (i, inner) { return '<g class="pk' + (i === pick ? " now" : "") + '"' + dl(i) + ">" + inner + "</g>"; };
      if (!p.table) {
        var cw = (b.w - g * (n - 1)) / n, z = Math.round(Math.min(cw * 0.46, b.h * 0.34)), py = b.y + 30 + z + 46;
        for (var i = 0; i < n; i++) {
          var x = b.x + i * (cw + g);
          var inner = function (on) {
            return icon(I[i], x + cw / 2 - z / 2, b.y + 26, z, on ? c.hi : "ic") + (P[i] ? txt(x + cw / 2, py + FS * 0.35, P[i], "t-code", "middle") : "") +
              line(x + 26, b.y + b.h - 70, x + cw - 26, b.y + b.h - 70, on ? c.hi : "mid", 4) + line(x + 26, b.y + b.h - 38, x + 26 + (cw - 52) * [0.6, 0.8, 0.5][i % 3], b.y + b.h - 38, on ? c.hi : "mid", 4);
          };
          s += rect(x, b.y, cw, b.h, 16, "mid") + inner(false) + pk(i, rect(x, b.y, cw, b.h, 16, c.hi + c.wash) + inner(true));
        }
        return s;
      }
      var lw = Math.round(b.w * 0.18), colw = (b.w - lw) / n, bh = 56, hh = Math.round(Math.min(112, (b.h - bh - 24) * 0.42)), rh = (b.h - bh - 24 - hh) / 3, zz = Math.min(hh - 18, colw - 30, 84);
      s += line(b.x, b.y + hh, b.x + b.w, b.y + hh, "mid");
      for (var r = 0; r < 3; r++) {
        var yy = b.y + hh + r * rh + rh / 2;
        if (r) s += line(b.x, b.y + hh + r * rh, b.x + b.w, b.y + hh + r * rh, "lo");
        s += line(b.x + 6, yy, b.x + 6 + (lw - 28) * [0.7, 0.85, 0.6][r], yy, "ic", 4);
      }
      s += line(b.x, b.y + hh + 3 * rh, b.x + b.w, b.y + hh + 3 * rh, "mid");
      for (var j = 0; j < n; j++) {
        var cx = b.x + lw + j * colw, mx = cx + colw / 2, by = b.y + b.h - bh;
        s += icon(I[j], mx - zz / 2, b.y + (hh - zz) / 2, zz, "ic") + (P[j] ? txt(mx, b.y + hh + rh / 2 + FS * 0.35, P[j], "t-code", "middle") : "") +
          line(cx + 22, b.y + hh + rh * 1.5, cx + colw - 22, b.y + hh + rh * 1.5, "mid", 4) + line(cx + 22, b.y + hh + rh * 2.5, cx + 22 + (colw - 44) * [0.7, 0.5, 0.85][j % 3], b.y + hh + rh * 2.5, "mid", 4);
        var btn = function (on) { return rect(cx + 10, by, colw - 20, bh, 14, on ? c.hi + c.wash : "mid") + dot(cx + 38, by + bh / 2, 9, on ? c.hi : "mid") + line(cx + 60, by + bh / 2, cx + colw - 34, by + bh / 2, on ? c.hi : "mid", 4); };
        s += btn(false) + pk(j, rect(cx + 4, b.y + 4, colw - 8, b.h - bh - 16, 12, c.hi + c.wash) + btn(true) + icon(I[j], mx - zz / 2, b.y + (hh - zz) / 2, zz, c.hi) + dot(cx + 38, by + bh / 2, 4, c.fill) +
          (P[j] ? txt(mx, b.y + hh + rh / 2 + FS * 0.35, P[j], "t-code" + c.tk, "middle") : "") + line(cx + 22, b.y + hh + rh * 1.5, cx + colw - 22, b.y + hh + rh * 1.5, c.hi, 4) + line(cx + 22, b.y + hh + rh * 2.5, cx + 22 + (colw - 44) * [0.7, 0.5, 0.85][j % 3], b.y + hh + rh * 2.5, c.hi, 4));
      }
      return s;
    },
    // A map cut into regions, a patchwork on a jittered grid with a ragged
    // edge, a few cells left out (`gaps`), one chosen with a pin on it
    // (`picks`, cells [col, row] the choice moves between under the
    // pointer, as a respondent clicks).
    map: function (b, p, c) {
      if (p.land) return mapShapes(b, p, c);
      var C = 6, R = 3, s = "", P = [];
      var jit = function (i, j, k) { var r = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453; return r - Math.floor(r) - 0.5; };
      for (var i = 0; i <= C; i++) {
        P.push([]);
        for (var j = 0; j <= R; j++) {
          var inX = i > 0 && i < C, inY = j > 0 && j < R, ex = (i === 0 ? 1 : i === C ? -1 : 0) * (inY ? Math.abs(jit(i, j, 3)) * b.w / C * 0.5 : 0), ey = (j === 0 ? 1 : j === R ? -1 : 0) * (inX ? Math.abs(jit(i, j, 4)) * b.h / R * 0.5 : 0);
          P[i].push([b.x + b.w * i / C + (inX ? jit(i, j, 1) * b.w / C * 0.5 : 0) + ex, b.y + b.h * j / R + (inY ? jit(i, j, 2) * b.h / R * 0.45 : 0) + ey]);
        }
      }
      var cell = function (i, j) { var q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]; return "M" + q.map(function (v) { return n1(v[0]) + " " + n1(v[1]); }).join("L") + "Z"; };
      var gaps = (p.gaps || [[0, 2], [5, 0]]).map(String);
      for (var a = 0; a < C; a++) for (var d = 0; d < R; d++) if (gaps.indexOf(a + "," + d) < 0) s += '<path class="glass" d="' + cell(a, d) + '"/>';
      var picks = p.picks || [[2, 1], [4, 0], [1, 2]];
      picks.forEach(function (q, k) {
        var cx = (P[q[0]][q[1]][0] + P[q[0] + 1][q[1]][0] + P[q[0] + 1][q[1] + 1][0] + P[q[0]][q[1] + 1][0]) / 4, cy = (P[q[0]][q[1]][1] + P[q[0] + 1][q[1]][1] + P[q[0] + 1][q[1] + 1][1] + P[q[0]][q[1] + 1][1]) / 4;
        var delay = ' style="animation-delay:' + (k * 1.2).toFixed(1) + "s;animation-duration:" + (picks.length * 1.2).toFixed(1) + 's"';
        s += '<g class="pk' + (k === 0 ? " now" : "") + '"' + delay + '><path class="area" d="' + cell(q[0], q[1]) + '"/><path class="' + c.hi + '" d="' + cell(q[0], q[1]) + '"/>' + icon("map-pin", cx - 26, cy - 44, 52, c.hi) + "</g>";
      });
      return s;
    },
    // A scatter plot on bare axes, one point clicked: a ring round it and
    // its values in a label (`tip`, one for each of `picks`). Under the
    // pointer the click moves between the points.
    scatter: function (b, p, c) {
      if (p.points) return scatterData(b, p, c);
      var s = axes(b), x0 = b.x + 14, y0 = b.y + b.h - 14, w = b.w - 34, h = b.h - 34, pts = [];
      for (var j = 0; j < 22; j++) {
        var u = 0.04 + j * 0.044, r = Math.sin(j * 12.9898) * 43758.5453, k = (r - Math.floor(r) - 0.5) * 0.24;
        pts.push([x0 + w * u, y0 - h * Math.min(0.95, Math.max(0.05, 0.9 - 0.82 * u + k))]);
      }
      pts.forEach(function (q) { s += dot(q[0], q[1], 7, "fill-mu"); });
      var picks = p.picks || [6, 15], T = p.tip || [];
      picks.forEach(function (j, i) {
        var q = pts[j], t = T[i] || T[0], tw = t ? t.length * FS * MONO + 28 : 0, th = FS + 22, tx = Math.min(q[0] + 24, b.x + b.w - tw), ty = Math.max(b.y, q[1] - th - 24);
        s += '<g class="pk' + (i === 0 ? " now" : "") + '" style="animation-name:hl-pick2;animation-delay:' + (i * 1.4).toFixed(1) + 's;animation-duration:2.8s">' + dot(q[0], q[1], 20, c.hi + c.wash) + dot(q[0], q[1], 8, c.fill) +
          (t ? rect(tx, ty, tw, th, 10, c.hi + " paper") + txt(tx + 14, ty + th / 2 + FS * 0.35, t, "t-code" + c.tk) : "") + "</g>";
      });
      return s;
    },
    // Repositories, each pulled: `lines` are their names.
    list: function (b, p, c) {
      var L = p.lines || [null, null, null], n = L.length, step = b.h / n, s = "";
      var fs = fitAll(L.map(function (l) { return l || ""; }), b.w, 120);
      for (var i = 0; i < n; i++) {
        var y = b.y + step * i + step / 2;
        s += icon("git-branch", b.x, y - 16, 32, "ic", 2.5);
        if (L[i]) s += txt(b.x + 52, y + fs * 0.34, L[i], "t-code", null, fs);
        else s += line(b.x + 56, y, b.x + 56 + (b.w - 120) * [0.7, 0.5, 0.62][i % 3], y, "mid");
        s += tick(b.x + b.w - 24, y, c.hi);
        if (i < n - 1) s += line(b.x, y + step / 2, b.x + b.w, y + step / 2, "lo");
      }
      return s;
    }
  };
  // A survey page: its progress (`progress`, a share), its question (`q`),
  // its choices (`options`), and its buttons. The buttons carry their
  // words where there is room: in a figure when the window is wide, in a
  // banner only when asked (`words`) and the words fit at the floor. Under
  // the pointer the answer moves from choice to choice and the progress
  // advances.
  function formBody(b, p, c, nav) {
    var big = FLOOR === MIN, s = "", opts = p.options || [null, null, null], n = opts.length, pick = p.pick == null ? 1 : p.pick;
    var nt = p.next || "Next", pt = p.prev || "Previous", bh = big && p.words ? FS + 32 : 44;
    var nW = big ? Math.round(nt.length * FS * MONO + 52) : 112, pW = big ? Math.round(pt.length * FS * MONO + 52) : 150;
    var wide = big ? !!p.words && b.w >= nW + (nav ? pW + 20 : 0) : b.w >= 250, nw = wide ? nW : bh + 24, pw = wide ? pW : bh + 24, top = b.y;
    if (p.progress) {
      s += line(b.x, top + 4, b.x + b.w, top + 4, "lo", 6) + '<g class="adv">' + line(b.x, top + 4, b.x + b.w * p.progress, top + 4, c.hi, 6) + "</g>";
      top += 40;
    }
    if (p.q) s += txt(b.x, top + 24, p.q, "t-code", null, fit(p.q, b.w));
    else s += line(b.x, top + 12, b.x + b.w * 0.7, top + 12, "ic", 7);
    var roomy = b.y + b.h - bh - top > 220, step = roomy ? 58 : 44, r = roomy ? 14 : 12, y = top + (roomy ? 78 : 68), fs = fitAll(opts.map(function (o) { return o || ""; }), b.w, 38);
    // `cards`: each choice a card the page's width, the chosen one in the
    // key, as a rendered page has them (and a text file never does). In a
    // banner, choices in words always take cards, each a row their height.
    var wordy = big && opts.some(function (o) { return o; });
    if (p.cards || wordy) {
      var ch = wordy ? FS + 18 : roomy ? 46 : 40, cs = ch + 10;
      y = top + (wordy ? 50 + ch / 2 : roomy ? 70 : 62);
      opts.forEach(function (o, i) {
        if (y > b.y + b.h - bh - ch / 2 - 8) return;
        var delay = ' style="animation-delay:' + (((i - pick + n) % n) * 1.2).toFixed(1) + "s;animation-duration:" + (n * 1.2).toFixed(1) + 's"';
        var lab = function (k) { return o ? txt(b.x + (wordy ? 52 : 44), y + FS * 0.35, o, "t-code" + (k ? c.tk : "")) : line(b.x + 44, y, b.x + 44 + (b.w - 66) * [0.62, 0.48, 0.56][i % 3], y, k ? c.hi : "mid", 4); }, dx = wordy ? 26 : 22, dr = wordy ? 11 : 9;
        s += rect(b.x, y - ch / 2, b.w, ch, 12, "mid") + dot(b.x + dx, y, dr, "mid") + lab(false);
        s += '<g class="pk' + (i === pick ? " now" : "") + '"' + delay + ">" + rect(b.x, y - ch / 2, b.w, ch, 12, c.hi + c.wash) + dot(b.x + dx, y, dr, c.hi) + dot(b.x + dx, y, dr * 0.45, c.fill) + lab(true) + "</g>";
        y += cs;
      });
    } else opts.forEach(function (o, i) {
      if (y > b.y + b.h - bh - 24) return;
      s += dot(b.x + r, y, r, i === pick ? c.hi : "mid") + dot(b.x + r, y, r * 0.46, c.fill + " pk" + (i === pick ? " now" : "")).replace("/>", ' style="animation-delay:' + (((i - pick + n) % n) * 1.2).toFixed(1) + "s;animation-duration:" + (n * 1.2).toFixed(1) + 's"/>');
      if (o) s += txt(b.x + 2 * r + 14, y + fs * 0.34, o, "t-code", null, fs);
      else s += line(b.x + 2 * r + 14, y, b.x + 2 * r + 14 + (b.w - 2 * r - 14) * [0.6, 0.48, 0.54][i % 3], y, "mid");
      y += step;
    });
    var by = b.y + b.h - bh, rr = bh > 44 ? 20 : 14, ty = by + bh / 2 + (bh > 44 ? FS * 0.35 : 8);
    s += rect(b.x + b.w - nw, by, nw, bh, rr, c.hi + c.wash);
    if (wide) s += txt(b.x + b.w - nw / 2, ty, nt, "t-btn" + c.tk, "middle");
    else s += '<path class="' + c.hi + '" d="M' + (b.x + b.w - nw / 2 - 4) + " " + (by + bh / 2 - 8) + 'l8 8 -8 8"/>';
    if (nav) {
      s += rect(b.x, by, pw, bh, rr, "ic");
      if (wide) s += txt(b.x + pw / 2, ty, pt, "t-btn", "middle");
      else s += '<path class="ic" d="M' + (b.x + pw / 2 + 4) + " " + (by + bh / 2 - 8) + 'l-8 8 8 8"/>';
    }
    return s;
  }

  // A conjoint question with its words: the question (`q`), and for each
  // offer its name (`heads`) and its attributes (`cells`, one list per
  // offer, in the order of `labels`). As buttons, each offer is a card, an
  // attribute a line led by its mark (`marks`, Tabler icons); as a table
  // (`table: true`), a row for each attribute, named, over a row of
  // buttons, as the template draws it. Under the pointer the choice moves
  // from offer to offer.
  function offerWords(b, p, c) {
    var C = p.cells, n = C.length, H = p.heads || [], L = p.labels || [], M = p.marks || [], pick = p.pick == null ? 1 : p.pick, s = ask(b, p.q), y0 = b.y + askH(p.q), bot = b.y + b.h;
    var pk = function (i, inner) { return '<g class="pk' + (i === pick ? " now" : "") + '"' + cycle(i, pick, n) + ">" + inner + "</g>"; };
    if (!p.table) {
      var g = 20, cw = (b.w - g * (n - 1)) / n, I = p.icons || [], z = 0;
      if (I.length) z = Math.min(96, Math.round((bot - y0) * 0.3));
      var hh = H.length ? FS + 46 : I.length ? z + 40 : 10, rs = (bot - y0 - hh - 16) / C[0].length;
      for (var i = 0; i < n; i++) {
        var x = b.x + i * (cw + g);
        var card = function (on) {
          var t = rect(x, y0, cw, bot - y0, 16, on ? c.hi + c.wash : "mid") + (H.length ? txt(x + 26, y0 + 22 + Math.round(FS * 0.8), H[i] || "", "t-code" + (on ? c.tk : " t-dim")) + line(x + 18, y0 + hh, x + cw - 18, y0 + hh, on ? c.hi : "lo", 2) : "") +
            (I[i] ? icon(I[i], x + cw / 2 - z / 2, y0 + 24, z, on ? c.hi : "ic") : "");
          C[i].forEach(function (v, r) {
            var m = y0 + hh + 8 + rs * (r + 0.5);
            // Under an offer's picture its attributes stand centered, unmarked.
            if (I.length) { t += typeof v === "number" ? rating(x + cw / 2 - ((p.max || 3) * 34 - 10) / 2 - 2, m, v, p.max || 3, on, c) : txt(x + cw / 2, m + FS * 0.35, v, "t-code" + (on ? c.tk : ""), "middle"); return; }
            if (M[r]) t += icon(M[r], x + 24, m - 21, 42, on ? c.hi : "ic", 2.5);
            t += typeof v === "number" ? rating(x + (M[r] ? 80 : 26), m, v, p.max || 3, on, c) : txt(x + (M[r] ? 80 : 26), m + FS * 0.35, v, "t-code" + (on ? c.tk : ""));
          });
          return t;
        };
        s += card(false) + pk(i, card(true));
      }
      return s;
    }
    var TI = p.icons || [], lw = 0, bh = FS + 30, hh2 = H.length ? FS + 36 : TI.length ? 84 : 0;
    L.forEach(function (l) { lw = Math.max(lw, l.length * FS * MONO); });
    lw += 30;
    var colw = (b.w - lw) / n, by = bot - bh, tb = by - 22, rh = (tb - y0 - hh2) / L.length;
    s += line(b.x, y0 + hh2, b.x + b.w, y0 + hh2, "mid") + line(b.x, tb, b.x + b.w, tb, "mid") + (p.corner ? txt(b.x, y0 + hh2 / 2 + FS * 0.35, p.corner, "t-code t-dim") : "");
    L.forEach(function (l, r) {
      if (r) s += line(b.x, y0 + hh2 + r * rh, b.x + b.w, y0 + hh2 + r * rh, "lo");
      s += txt(b.x, y0 + hh2 + rh * (r + 0.5) + FS * 0.35, l, "t-code t-dim");
    });
    for (var j = 0; j < n; j++) {
      var cx = b.x + lw + j * colw, mx = cx + colw / 2;
      var col = function (on) {
        var t = H.length ? txt(mx, y0 + hh2 / 2 + FS * 0.35, H[j] || "", "t-code" + (on ? c.tk : ""), "middle") : TI[j] ? icon(TI[j], mx - 30, y0 + hh2 / 2 - 30, 60, on ? c.hi : "ic") : "";
        C[j].forEach(function (v, r) {
          var my = y0 + hh2 + rh * (r + 0.5);
          t += typeof v === "number" ? rating(mx - ((p.max || 3) * 34 - 10) / 2, my, v, p.max || 3, on, c) : txt(mx, my + FS * 0.35, v, "t-code" + (on ? c.tk : ""), "middle");
        });
        return t;
      };
      var btn = function (on) { return rect(cx + 10, by, colw - 20, bh, 14, on ? c.hi + c.wash : "mid") + (p.buttons ? txt(mx, by + bh / 2 + FS * 0.35, p.buttons[j], "t-code" + (on ? c.tk : ""), "middle") : dot(mx, by + bh / 2, 12, on ? c.hi : "mid") + (on ? dot(mx, by + bh / 2, 5, c.fill) : "")); };
      s += col(false) + btn(false) + pk(j, rect(cx + 6, y0 + 6, colw - 12, tb - y0 - 12, 12, c.hi + c.wash) + col(true) + btn(true));
    }
    return s;
  }

  // A rating: `n` of `max` dots filled, as freshness or quality is shown.
  function rating(x, m, n, max, on, c) {
    var s = "";
    for (var i = 0; i < max; i++) s += dot(x + 12 + i * 34, m, 12, i < n ? (on ? c.hi : "ic") : "mid") + (i < n ? dot(x + 12 + i * 34, m, 6, on ? c.fill : "fill-mu") : "");
    return s;
  }

  // A map from its shapes, as a page shows it with Leaflet: the question
  // (`q`), then the map in its frame, with the zoom buttons in a corner. `land` is the ground's outline and `borders` the lines between
  // its regions, both paths on a `box` [w, h]; `picks` are the regions the
  // click moves between under the pointer, each { d, at, name }: its
  // outline, where its pin stands and the name shown beside it.
  function mapShapes(b, p, c) {
    var B = p.box, y0 = b.y + askH(p.q), fh = b.y + b.h - y0, s = ask(b, p.q) + rect(b.x, y0, b.w, fh, 12, "mid");
    var pad = 16, zw = 52, k = Math.min((b.w - 2 * pad) / B[0], (fh - 2 * pad) / B[1]), mx = b.x + (b.w - B[0] * k) / 2, my = y0 + (fh - B[1] * k) / 2;
    var g = function (inner, sw) { return '<g transform="translate(' + n1(mx) + " " + n1(my) + ") scale(" + k.toFixed(4) + ')" stroke-width="' + ((sw || 2) / k).toFixed(2) + '">' + inner + "</g>"; };
    s += g('<path class="glass" d="' + p.land + '"' + (p.borders ? ' style="stroke:none"' : "") + "/>" + (p.borders ? '<path class="ic" d="' + p.borders + '"/>' : ""), 2);
    // The zoom buttons stand in the open sea at the bottom left.
    var zx = b.x + pad, zy = y0 + fh - pad - zw * 2;
    s += rect(zx, zy, zw, zw * 2, 10, "sil") + line(zx, zy + zw, zx + zw, zy + zw, "mid", 2) + icon("plus", zx + 11, zy + 11, 30, "ic", 2.5) + icon("minus", zx + 11, zy + zw + 11, 30, "ic", 2.5);
    var P = p.picks || [], n = P.length;
    P.forEach(function (q, i) {
      var px = mx + q.at[0] * k, py = my + q.at[1] * k, tw = q.name.length * FS * MONO + 32, th = FS + 22, tx = Math.min(px + 34, b.x + b.w - pad - tw), ty = py - th - 30;
      if (tx < px + 34) tx = px - 34 - tw;
      s += '<g class="pk' + (i === 0 ? " now" : "") + '"' + cycle(i, 0, n) + ">" + g('<path class="area" d="' + q.d + '"/><path class="' + c.hi + '" d="' + q.d + '"/>', 3) +
        icon("map-pin", px - 28, py - 50, 56, c.hi) + rect(tx, ty, tw, th, 10, c.hi + " paper") + txt(tx + 16, ty + th / 2 + FS * 0.35, q.name, "t-code" + c.tk) + "</g>";
    });
    return s;
  }

  // A scatter plot of real data, as a page shows it: the question (`q`),
  // its points (`points`, [x, y]) on axes from `xlim` and `ylim`, numbered
  // at `xticks` and `yticks` and named (`xlab`, `ylab`); the click moves
  // between `picks` (indices into the points), each with its values in a
  // label (`tip`).
  function scatterData(b, p, c) {
    var y0 = b.y + askH(p.q), s = ask(b, p.q), XT = p.xticks || [], YT = p.yticks || [], yl = 0;
    if (p.numbers !== false) YT.forEach(function (t) { yl = Math.max(yl, String(t).length * FS * MONO); });
    if (p.ylab) yl = Math.max(yl, p.ylab.length * FS * MONO);
    var ax = b.x + yl + 18, top = y0 + FS + 8, ay = b.y + b.h - FS - 18, w = b.x + b.w - ax, h = ay - top;
    var X = function (v) { return ax + 16 + (w - 32) * (v - p.xlim[0]) / (p.xlim[1] - p.xlim[0]); }, Y = function (v) { return ay - 12 - (h - 24) * (v - p.ylim[0]) / (p.ylim[1] - p.ylim[0]); };
    s += '<path class="ic" d="M' + n1(ax) + " " + n1(top) + "V" + n1(ay) + "H" + n1(ax + w) + '"/>';
    var nums = p.numbers !== false;
    XT.forEach(function (t) { s += line(X(t), ay, X(t), ay + 10, "ic", 2.5) + (nums ? txt(X(t), ay + FS + 10, String(t), "t-code t-dim", "middle") : ""); });
    YT.forEach(function (t) { s += line(ax - 10, Y(t), ax, Y(t), "ic", 2.5) + (nums ? txt(ax - 18, Y(t) + FS * 0.35, String(t), "t-code t-dim", "end") : ""); });
    if (p.ylab) s += txt(ax - 18, top - 8 + FS * 0.35, p.ylab, "t-code", "end");
    if (p.xlab) s += txt(ax + w, ay + FS + 10, p.xlab, "t-code", "end");
    p.points.forEach(function (q) { s += dot(X(q[0]), Y(q[1]), 7, "fill-mu"); });
    var picks = p.picks || [0], T = p.tip || [];
    picks.forEach(function (j, i) {
      var q = p.points[j], qx = X(q[0]), qy = Y(q[1]), t = T[i] || "", tw = t.length * FS * MONO + 28, th = FS + 22, tx = Math.min(qx + 26, b.x + b.w - tw), ty = Math.max(y0, qy - th - 26);
      s += '<g class="pk' + (i === 0 ? " now" : "") + '" style="animation-name:hl-pick2;animation-delay:' + (i * 1.4).toFixed(1) + 's;animation-duration:2.8s">' + dot(qx, qy, 20, c.hi + c.wash) + dot(qx, qy, 8, c.fill) +
        (t ? rect(tx, ty, tw, th, 10, c.hi + " paper") + txt(tx + 14, ty + th / 2 + FS * 0.35, t, "t-code" + c.tk) : "") + "</g>";
    });
    return s;
  }

  // ---- The parts. Each is drawn at its origin; its group is moved there. ----
  // A caption stands under its part, in the part's own span (the image
  // adds it, outside the key part's shade, which would smudge its letters).
  function caption(p, b) { return p.label ? txt(b.w / 2, b.h + Math.round(CAP * 0.82), p.label, "t-cap" + (p.key ? " t-k" : ""), "middle", fit(p.label, b.w + 72)) : ""; }
  function drawTile(p, b) {
    var z = Math.round(b.w * 0.47);
    return rect(0, 0, b.w, b.w, Math.round(b.w * 0.2), p.key ? "pane" : "sil") + icon(p.icon, (b.w - z) / 2, (b.w - z) / 2, z, p.key ? "hi" : "ic");
  }
  // `sparkle`: three stars at a window's top right corner, for the new one
  // in a before and after; they twinkle under the pointer.
  function stars(b) {
    var s = "";
    [[b.w + 4, -34, 28, 0], [b.w + 46, 10, 17, 0.3], [b.w - 46, -58, 14, 0.6]].forEach(function (v) { s += '<path class="hi wash tw" style="animation-delay:-' + v[3] + 's" d="' + star4(v[0], v[1], v[2]) + '"/>'; });
    return s;
  }
  // What twinkles on a key part stands outside its shadow (`q.over`, drawn after the `.forward` group, in the same place): inside it, each twinkle painted the shadow again, and Chrome lifted the part into layers under the pointer.
  function aside(p, q, s) {
    if (!p.key || !q) return s;
    q.over = (q.over || "") + s;
    return "";
  }
  // A window: three dots, then its name, or its address in a pill.
  function drawWindow(p, b, q) {
    var s = rect(0, 0, b.w, b.h, 18, p.key ? "pane" : "sil"), f = BODY[p.body];
    if (!f) throw new Error("hairline: no window content " + p.body);
    if ((p.name || p.url) && FLOOR === MIN) throw new Error("hairline: a banner's window takes no name or address (its letters would be under the floor)");
    // A file is a sheet with its corner folded, and no title bar.
    if (p.file) {
      var k = 40;
      return '<path class="' + (p.key ? "pane" : "sil") + '" d="M14 0H' + (b.w - k) + "L" + b.w + " " + k + "V" + (b.h - 14) + "A14 14 0 0 1 " + (b.w - 14) + " " + b.h + "H14A14 14 0 0 1 0 " + (b.h - 14) + 'V14A14 14 0 0 1 14 0Z"/><path class="' + (p.key ? "hi" : "ic") + '" d="M' + (b.w - k) + " 0V" + (k - 8) + "A8 8 0 0 0 " + (b.w - k + 8) + " " + k + "H" + b.w + '"/>' +
        f({ x: 28, y: 50, w: b.w - 56, h: b.h - 76 }, p, tone(p)) + (p.sparkle ? aside(p, q, stars(b)) : "");
    }
    // A bare window is a plain sheet: no title bar.
    if (p.bare) return s + f({ x: 28, y: 28, w: b.w - 56, h: b.h - 56 }, p, tone(p)) + (p.sparkle ? aside(p, q, stars(b)) : "");
    s += line(0, BAR, b.w, BAR, p.key ? "hi" : "mid", 2);
    for (var i = 0; i < 3; i++) s += '<circle class="' + (p.key ? "hi" : "ic") + '" cx="' + (24 + i * 17) + '" cy="' + (BAR / 2) + '" r="4.5" stroke-width="2"/>';
    if (p.url) {
      var uw = Math.min(b.w - 180, p.url.length * 21 * MONO + 56);
      s += rect(b.w / 2 - uw / 2, 8, uw, 28, 14, p.key ? "hi" : "mid").replace("/>", ' stroke-width="2"/>') + txt(b.w / 2, 29, p.url, "t-name" + (p.key ? " t-k" : ""), "middle");
    } else if (p.name) s += txt(84, 29, p.name, "t-name" + (p.key ? " t-k" : ""), null, fit(p.name, b.w - 100, 21));
    s += f({ x: 26, y: BAR + 24, w: b.w - 52, h: b.h - BAR - 48 }, p, tone(p));
    if (p.sparkle) s += aside(p, q, stars(b));
    // A badge: a tick at the window's corner, for what has been checked.
    if (p.badge) s += dot(b.w - 8, 8, 20, p.key ? "pane" : "sil") + tick(b.w - 16, 8, p.key ? "hi" : "ic");
    return s;
  }
  // A card: an icon, a name, and under the name a note or a row of chips.
  function drawCard(p, b) {
    var c = tone(p), s = rect(0, 0, b.w, b.h, 26, p.key ? "pane" : "sil") + icon(p.icon, 32, (b.h - 56) / 2, 56, p.key ? "hi" : "ic");
    var x = 116, two = p.note || p.chips;
    s += txt(x, p.chips ? 52 : two ? 56 : b.h / 2 + 13, p.name, "t-card");
    if (p.note) s += txt(x, 99, p.note, "t-cap", null, fit(p.note, b.w - x - 28, 24));
    if (p.chips) {
      var all = p.chips.join("").length, fs = Math.min(24, Math.floor((b.w - x - 24 - p.chips.length * 40) / (all * MONO))), cx = x;
      p.chips.forEach(function (t) {
        var w = t.length * fs * MONO + 28;
        s += rect(cx, 68, w, 44, 12, p.key ? "hi" : "mid").replace("/>", ' stroke-width="2"/>') + txt(cx + w / 2, 90 + fs * 0.34, t, "t-btn" + c.tk, "middle", fs);
        cx += w + 12;
      });
    }
    return s;
  }
  // A timeline: a rule with a point for each entry, its year over the rule
  // and its name under it; `hi` is the entry in the key.
  function drawTimeline(p, b) {
    var E = p.entries, n = E.length, pad = 66, y = b.h / 2 - 4, s = line(6, y, b.w - 6, y, "ic");
    E.forEach(function (e, i) {
      var x = pad + i * (b.w - 2 * pad) / (n - 1), on = i === p.hi;
      s += dot(x, y, on ? 12 : 10, on ? "pane" : "sil");
      if (on) s += dot(x, y, 5, "fill-k");
      s += txt(x, y - 30, e[0], "t-cap" + (on ? " t-k" : ""), "middle");
      s += txt(x, y + 50, e[1], "t-cap" + (on ? " t-k" : " t-dim"), "middle", fit(e[1], (b.w - 2 * pad) / (n - 1) - 8, 24));
    });
    return s;
  }
  // A layer: a plane at a slant across the stage's width, its nodes at
  // fractions of it, and edges between them.
  var LAYER_W = 500, LAYER_H = 136, SLANT = 112;
  function layerPoint(u, v) { return { x: SLANT * (1 - v) + u * (LAYER_W - SLANT), y: v * LAYER_H }; }
  function drawLayer(p) {
    var s = '<path class="' + (p.key ? "pane" : "sil") + '" d="M' + SLANT + " 0H" + LAYER_W + "L" + (LAYER_W - SLANT) + " " + LAYER_H + 'H0Z"/>';
    (p.edges || []).forEach(function (e) {
      var a = layerPoint.apply(null, p.nodes[e[0]]), c = layerPoint.apply(null, p.nodes[e[1]]);
      s += line(a.x, a.y, c.x, c.y, p.key ? "hi" : "mid");
    });
    p.nodes.forEach(function (n) { var q = layerPoint(n[0], n[1]); s += dot(q.x, q.y, 8, p.key ? "fill-k" : "fill-mu"); });
    if (p.label) s += txt(LAYER_W + 6, LAYER_H / 2 + 9, p.label, "t-cap" + (p.key ? " t-k" : ""));
    return s;
  }

  // ---- Figures: things drawn as they look (a car, a turbine, a cloud),
  // each to fill its box. A figure is drawn on a small grid of its own and
  // scaled to the box, its strokes kept at the picture's weight; one that
  // stands on the ground is set at its box's foot. A figure may name
  // anchors (a car's charging port), which a cable link joins, and may mark
  // a group to turn with the pointer (`data-spin`). ----
  function fitBox(b, dw, dh, ax, ay) {
    var s = Math.min(b.w / dw, b.h / dh);
    return { s: s, x: (b.w - dw * s) * (ax == null ? 0.5 : ax), y: (b.h - dh * s) * (ay == null ? 0.5 : ay) };
  }
  function scaled(f, inner) {
    return '<g transform="translate(' + n1(f.x) + " " + n1(f.y) + ") scale(" + f.s.toFixed(4) + ')" stroke-width="' + (3 / f.s).toFixed(3) + '">' + inner + "</g>";
  }
  // A smooth line through points (Catmull-Rom), to open a path or go on with one.
  function smooth(P, go) {
    var d = (go ? "L" : "M") + n1(P[0][0]) + " " + n1(P[0][1]);
    for (var i = 0; i < P.length - 1; i++) {
      var a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], e = P[Math.min(i + 2, P.length - 1)];
      d += "C" + n1(b[0] + (c[0] - a[0]) / 6) + " " + n1(b[1] + (c[1] - a[1]) / 6) + " " + n1(c[0] - (e[0] - b[0]) / 6) + " " + n1(c[1] - (e[1] - b[1]) / 6) + " " + n1(c[0]) + " " + n1(c[1]);
    }
    return d;
  }
  var FIG = {
    // From one thing to the next: a round badge in the key's wash with an
    // arrow in it, between a before and an after. Under the pointer the
    // arrow leans toward what it points at.
    advance: function (b) {
      var r = Math.min(b.w, b.h) / 2 - 3, x = b.w / 2, y = b.h / 2;
      return dot(x, y, r, "hi wash") + '<g class="nd"><path class="hi" stroke-width="6" d="M' + n1(x - r * 0.4) + " " + n1(y) + "H" + n1(x + r * 0.36) + "M" + n1(x + r * 0.04) + " " + n1(y - r * 0.34) + "L" + n1(x + r * 0.38) + " " + n1(y) + "L" + n1(x + r * 0.04) + " " + n1(y + r * 0.34) + '"/></g>';
    },
    // An open book, a line being written on its right page, the pen at the
    // line's end; under the pointer the pen writes on.
    book: function (b, p, c) {
      var f = fitBox(b, 310, 214), cls = p.key ? "pane" : "sil", s = "";
      s += '<path class="' + cls + '" d="M150 44C112 26 52 24 12 34V186C52 176 112 178 150 196Z"/><path class="' + cls + '" d="M150 44C188 26 248 24 288 34V186C248 176 188 178 150 196Z"/>';
      s += '<path class="ic" d="M150 44V196M12 186V196C52 186 112 188 150 206C188 188 248 186 288 196V186"/>';
      [[64, 92], [86, 110], [108, 84], [130, 104], [152, 70]].forEach(function (v) { s += '<path class="mid" d="M34 ' + v[0] + "H" + (34 + v[1]) + '"/>'; });
      s += '<path class="mid" d="M172 64H262M172 86H244"/><path class="' + c.hi + '" stroke-width="4" d="M172 114c8 -14 16 -14 20 0s12 14 20 0s12 -14 20 0"/>';
      s += '<g class="nd"><g transform="rotate(38 234 118)">' + rect(226, 20, 16, 78, 6, c.hi + " paper") + '<path class="' + c.hi + ' paper" d="M226 98L234 118L242 98Z"/><path class="' + c.hi + '" d="M226 34H242"/></g></g>';
      return scaled(f, s);
    },
    // A bowl of food, chopsticks laid across it, steam rising.
    bowl: function (b, p, c) {
      var f = fitBox(b, 270, 214, 0.5, 1), cls = p.key ? "pane" : "sil", s = "";
      [[96, 0], [132, 0.5], [168, 1]].forEach(function (v) { s += '<path class="ic fl" style="animation-delay:-' + v[1] + 's" d="M' + v[0] + ' 62c-12 -12 12 -20 0 -32s12 -20 0 -28"/>'; });
      s += '<path class="' + c.hi + '" d="M46 96C72 70 196 70 222 96"/>';
      s += '<path class="' + cls + '" d="M20 96H250C246 156 204 192 135 192C66 192 24 156 20 96Z"/>' + rect(100, 192, 70, 14, 5, cls) + '<path class="mid" d="M34 124C80 132 190 132 236 124"/>';
      s += '<path class="ic" stroke-width="6" d="M118 88L262 22M128 96L266 40"/>';
      return scaled(f, s);
    },
    // A coupe glass, the drink in it, a citrus wheel on its rim and
    // bubbles that rise under the pointer.
    coupe: function (b, p, c) {
      var f = fitBox(b, 220, 260, 0.5, 1), cls = p.key ? "pane" : "sil", s = "";
      s += '<path class="' + cls + '" d="M20 40H180C176 92 140 114 100 114C60 114 24 92 20 40Z"/><path class="' + c.hi + c.wash + '" d="M30 58H170C164 92 136 106 100 106C64 106 36 92 30 58Z"/>';
      [[80, 88, 0], [104, 78, 0.4], [124, 92, 0.8]].forEach(function (v) { s += dot(v[0], v[1], 4, c.hi + " fl").replace("/>", ' style="animation-delay:-' + v[2] + 's"/>'); });
      s += '<path class="' + cls + '" d="M100 114V222M52 230A48 10 0 1 0 148 230A48 10 0 1 0 52 230Z"/>';
      s += dot(180, 40, 26, c.hi + " paper") + '<path class="' + c.hi + '" d="M180 18V62M158 40H202M164 24L196 56M196 24L164 56"/>' + dot(180, 40, 17, c.hi);
      return scaled(f, s);
    },
    // A cocktail shaker, cap, strainer and tin; under the pointer it
    // shakes.
    shaker: function (b, p, c) {
      var f = fitBox(b, 140, 262, 0.5, 1), cls = p.key ? "pane" : "sil";
      return scaled(f, '<g class="nd">' + rect(52, 6, 36, 26, 8, cls) + '<path class="' + cls + '" d="M40 32H100L112 72H28Z"/><path class="' + cls + '" d="M26 80H114L100 254H40Z"/><path class="mid" d="M30 120H110M34 160H106"/></g>');
    },
    // The signs of a sum, between the parts it adds up: `of: "plus"` or
    // "equals", in the muted ink, as large as the box.
    op: function (b, p) {
      var r = Math.min(b.w, b.h) / 2 - 6, x = b.w / 2, y = b.h / 2, e = r * 0.32;
      return '<path class="ic" stroke-width="8" d="' + (p.of === "equals" ? "M" + n1(x - r) + " " + n1(y - e) + "H" + n1(x + r) + "M" + n1(x - r) + " " + n1(y + e) + "H" + n1(x + r) : "M" + n1(x - r) + " " + n1(y) + "H" + n1(x + r) + "M" + n1(x) + " " + n1(y - r) + "V" + n1(y + r)) + '"/>';
    },
    // RStudio's mark: the letter R in a round badge, always in the image's
    // color, as the language marks are.
    rstudio: function (b) {
      var f = fitBox(b, 24, 24);
      return scaled(f, '<circle class="hi wash" cx="12" cy="12" r="10.5"/><path class="hi" stroke-width="' + (12 / f.s).toFixed(3) + '" d="M9 17.2V6.8h4.4a2.9 2.9 0 0 1 0 5.8H9M13 12.6l3.6 4.6"/>');
    },
    // An electric car from the side, its nose to the left, its charging port
    // at the rear.
    car: function (b, p, c, q) {
      var f = fitBox(b, 240, 96, 0.5, 1), body = p.key ? "pane" : "sil";
      q.anchors = { port: [f.x + 217 * f.s, f.y + 58 * f.s], top: [f.x + 146 * f.s, f.y + 15 * f.s] };
      return scaled(f,
        '<path class="' + body + '" d="M12 76C5 76 5 62 12 56C30 48 52 46 74 43C88 26 104 15 128 15L164 15C188 16 206 30 218 42C228 44 234 52 234 62L234 72C234 76 230 78 226 78L203 78A21 21 0 0 0 161 78L79 78A21 21 0 0 0 37 78L16 78C13 78 12 77 12 76Z"/>' +
        '<path class="glass" d="M86 42C96 30 108 22 128 21L148 21L148 42Z"/><path class="glass" d="M156 21L164 21C182 22 196 31 205 42L156 42Z"/>' +
        '<path class="ic" d="M124 53h13M13 61l8 -2M229 55l3 7"/>' +
        dot(58, 78, 17, body) + dot(58, 78, 6, "ic") + dot(182, 78, 17, body) + dot(182, 78, 6, "ic") + dot(217, 58, 4, c.fill));
    },
    // A charging post, its plug at the left.
    charger: function (b, p, c, q) {
      var f = fitBox(b, 64, 142, 0.5, 1), cls = p.key ? "pane" : "sil";
      q.anchors = { port: [f.x + 5 * f.s, f.y + 74 * f.s], top: [f.x + 32 * f.s, f.y + 4 * f.s] };
      return scaled(f, '<path class="ic" d="M2 140H62"/>' + rect(10, 4, 44, 136, 12, cls) + rect(18, 16, 28, 28, 7, c.hi + c.wash) +
        '<path class="' + c.fill + ' fl" d="M33.5 20L26.5 31H31.5L30 40L38 28.5H33Z"/>' + rect(3, 64, 13, 20, 4, cls) + '<path class="mid" d="M22 62H42M22 76H36"/>');
    },
    // A wind turbine; its blades turn with the pointer.
    turbine: function (b, p) {
      var f = fitBox(b, 200, 300, 0.5, 1), cls = p.key ? "pane" : "sil", blades = "";
      [10, 130, 250].forEach(function (a) { blades += '<path class="' + cls + '" transform="rotate(' + a + ')" d="M-5 0C-12 -30 -7 -72 0 -92C5 -72 9 -30 5 0Z"/>'; });
      return scaled(f, '<path class="' + cls + '" d="M95 100L92 298H108L105 100Z"/><path class="ic" d="M78 298H122"/>' +
        '<g data-spin="80" data-base="translate(100 96)" transform="translate(100 96)">' + blades + "</g>" + dot(100, 96, 8, cls));
    },
    // A solar panel on its post.
    solar: function (b, p) {
      var f = fitBox(b, 220, 140, 0.5, 1), TL = [30, 50], TR = [182, 16], BR = [206, 84], BL = [54, 118], g = "";
      var mix = function (a, d, t) { return n1(a[0] + (d[0] - a[0]) * t) + " " + n1(a[1] + (d[1] - a[1]) * t); };
      [0.25, 0.5, 0.75].forEach(function (t) { g += "M" + mix(TL, TR, t) + "L" + mix(BL, BR, t); });
      g += "M" + mix(TL, BL, 0.5) + "L" + mix(TR, BR, 0.5);
      return scaled(f, '<path class="ic" d="M132 96V138M104 138H160M132 122L158 138"/>' +
        '<path class="' + (p.key ? "pane" : "glass") + '" d="M' + TL.join(" ") + "L" + TR.join(" ") + "L" + BR.join(" ") + "L" + BL.join(" ") + 'Z"/><path class="' + (p.key ? "hi" : "ic") + '" d="' + g + '" stroke-width="' + (2 / f.s).toFixed(3) + '"/>');
    },
    // A crescent moon and two stars.
    moon: function (b, p) {
      var f = fitBox(b, 100, 100);
      return scaled(f, '<path class="' + (p.key ? "pane" : "sil") + '" d="M56 12A40 40 0 1 0 88 64A31 31 0 0 1 56 12Z"/><g class="tw"><path class="ic" d="M82 14v12M76 20h12"/></g><g class="tw" style="animation-delay:-.5s"><path class="ic" d="M94 38v8M90 42h8"/></g>');
    },
    // The ground: a line at the box's foot, with tufts of grass; `plain`, a
    // bare line, for a desk or a floor.
    ground: function (b, p) {
      var y = b.h, s = line(0, y, b.w, y, "ic");
      if (p.plain) return s;
      [0.06, 0.52, 0.95].forEach(function (t) {
        var x = n1(b.w * t);
        s += '<path class="ic" d="M' + x + " " + y + "q-4 -16 -12 -20M" + x + " " + y + "q1 -18 7 -25M" + x + " " + y + 'q6 -9 15 -11"/>';
      });
      return s;
    },
    // A line that rises to an arrow, a point at each turn; `sun` adds a sun
    // at its upper left.
    trend: function (b, p, c) {
      var P = [[0.03, 0.9], [0.2, 0.74], [0.36, 0.78], [0.54, 0.52], [0.7, 0.44], [0.84, 0.2], [0.97, 0.04]], d = "", s = "";
      P.forEach(function (v, i) { d += (i ? "L" : "M") + n1(b.w * v[0]) + " " + n1(b.h * v[1]); });
      var a = P[P.length - 2], e = P[P.length - 1], ex = b.w * e[0], ey = b.h * e[1], ang = Math.atan2(ey - b.h * a[1], ex - b.w * a[0]);
      d += "M" + n1(ex - 22 * Math.cos(ang - 0.5)) + " " + n1(ey - 22 * Math.sin(ang - 0.5)) + "L" + n1(ex) + " " + n1(ey) + "L" + n1(ex - 22 * Math.cos(ang + 0.5)) + " " + n1(ey - 22 * Math.sin(ang + 0.5));
      s = '<path class="' + c.hi + '" d="' + d + '" stroke-width="4"/>';
      P.slice(0, -1).forEach(function (v) { s += dot(b.w * v[0], b.h * v[1], 7, c.fill); });
      if (p.sun) s += dot(b.w * 0.12, b.h * 0.14, 42, c.hi + c.wash);
      return s;
    },
    // A cloud, an arrow rising into it.
    cloud: function (b, p, c) {
      var f = fitBox(b, 240, 132);
      return scaled(f, '<path class="' + (p.key ? "pane" : "sil") + '" d="M58 120C22 120 10 84 40 70C34 36 76 20 96 42C112 8 166 12 170 54C210 48 226 96 196 114C188 119 178 120 168 120Z"/>' +
        '<path class="' + c.hi + '" d="M120 102V60M104 76L120 60L136 76"/>');
    },
    // A shipping container, Docker's whale on its side; under the pointer
    // it is lifted, as a thing being deployed.
    container: function (b, p, c) {
      var f = fitBox(b, 300, 190, 0.5, 1), cls = p.key ? "pane" : "sil", ribs = "";
      [26, 46, 66, 186, 206, 226].forEach(function (x) { ribs += "M" + x + " 58V170"; });
      return scaled(f, '<g data-ot="0,-14"><path class="' + cls + '" d="M6 44L54 6H294L246 44Z"/><path class="' + cls + '" d="M246 44L294 6V146L246 184Z"/>' + rect(6, 44, 240, 140, 4, cls) +
        '<path class="mid" d="' + ribs + 'M262 46V160M278 33V147"/>' + icon("brand-docker", 86, 74, 80, c.hi, 3 / f.s) + "</g>");
    },
    // A database: three disks.
    db: function (b, p, c) {
      var f = fitBox(b, 140, 176), cls = p.key ? "pane" : "sil";
      return scaled(f, '<path class="' + cls + '" d="M12 28V148A58 20 0 0 0 128 148V28"/><ellipse class="' + cls + '" cx="70" cy="28" rx="58" ry="20"/>' +
        '<path class="' + (p.key ? "hi" : "ic") + '" d="M12 68A58 20 0 0 0 128 68M12 108A58 20 0 0 0 128 108"/>' + [61, 101, 141].map(function (y, i) { return dot(104, y, 3.5, c.fill + " fl").replace("/>", ' style="animation-delay:-' + (i * 0.5).toFixed(1) + 's"/>'); }).join(""));
    },
    // surveydown's mark: a hexagon holding S and an arrow down; with
    // `inner: "studio"`, sdstudio's, holding a checklist's window.
    hex: function (b, p, c) {
      var f = fitBox(b, 200, 220);
      return scaled(f, '<path class="' + (p.key ? "pane" : "sil") + '" d="M100 8L188 59V161L100 212L12 161V59Z"/>' + rect(46, 62, 108, 80, 12, (p.key ? "hi" : "ic") + " paper") +
        (p.inner === "studio"
          ? '<path class="' + c.hi + '" d="M46 82H154M62 100l6 6 10 -12M90 100H138M90 122H126" stroke-width="5"/>' + rect(60, 112, 18, 18, 4, c.hi).replace("/>", ' stroke-width="5"/>')
          : '<text class="t-logo' + c.tk + '" x="60" y="124">S</text><path class="' + c.hi + '" d="M126 82V122M112 109L126 123L140 109" stroke-width="7"/>') +
        '<path class="' + c.hi + '" d="M60 166H140" stroke-width="7"/>');
    },
    // A jigsaw piece, its span in cells taken whole so that pieces meet:
    // `tabs` gives its four sides from the top, clockwise (1 a tab, -1 a
    // notch, 0 flat); it holds an `icon`, and under it a `name`.
    piece: function (b, p, c) {
      var w = b.w, h = b.h, r = Math.min(w, h) * 0.1, n = r * 0.6, S = [[0, 0, 1, 0, w], [w, 0, 0, 1, h], [w, h, -1, 0, w], [0, h, 0, -1, h]], d = "M0 0";
      S.forEach(function (s, i) {
        var t = (p.tabs || [])[i], m = s[4] / 2;
        if (t) d += "L" + n1(s[0] + s[2] * (m - n)) + " " + n1(s[1] + s[3] * (m - n)) + "A" + n1(r) + " " + n1(r) + " 0 1 " + (t > 0 ? 1 : 0) + " " + n1(s[0] + s[2] * (m + n)) + " " + n1(s[1] + s[3] * (m + n));
        d += "L" + (s[0] + s[2] * s[4]) + " " + (s[1] + s[3] * s[4]);
      });
      var z = p.name ? Math.min(96, Math.round(h * 0.36)) : 76, top = p.name ? (h - z - 18 - FS) / 2 : (h - z) / 2;
      return '<path class="' + (p.key ? "pane" : "sil") + '" d="' + d + 'Z"/>' + (p.icon ? icon(p.icon, w / 2 - z / 2, top, z, p.key ? "hi" : "ic") : "") +
        (p.name ? txt(w / 2, top + z + 18 + FS * 0.8, p.name, "t-cap" + c.tk, "middle") : "");
    },
    // A page under a magnifying glass.
    paper: function (b, p, c) {
      var f = fitBox(b, 176, 236);
      return scaled(f, rect(6, 6, 136, 196, 10, p.key ? "pane" : "sil") + '<path class="ic" d="M26 34H86" stroke-width="7"/>' +
        '<path class="mid" d="M26 62H122M26 84H110M26 106H122M26 128H70M26 150H60"/>' + dot(118, 158, 42, (p.key ? "hi" : "ic") + " paper") + '<path class="mid" d="M98 150H140M102 168H132"/>' +
        '<path class="' + c.hi + '" d="M148 190L168 212" stroke-width="8"/>');
    },
    // A ring-bound notebook with a checklist.
    notebook: function (b, p, c) {
      var f = fitBox(b, 176, 236), s = rect(22, 8, 140, 220, 12, p.key ? "pane" : "sil");
      for (var i = 0; i < 6; i++) s += '<path class="ic" d="M10 ' + (36 + i * 33) + 'h24" stroke-width="5"/>';
      for (var j = 0; j < 4; j++) {
        var y = 40 + j * 46;
        s += rect(56, y, 24, 24, 6, "mid") + (j < 3 ? '<path class="' + c.hi + ' st" style="animation-delay:' + (0.2 + j * 0.4).toFixed(1) + 's" d="M61 ' + (y + 12) + 'l5 5 9 -11"/>' : "") + '<path class="mid" d="M94 ' + (y + 12) + "h" + [50, 36, 44, 30][j] + '"/>';
      }
      return scaled(f, s);
    },
    // A gear that turns with the pointer, `icon` at its middle.
    gear: function (b, p, c) {
      var R = Math.min(b.w, b.h) / 2 - 2, n = 8, w = Math.PI * 2 / n, d = "", pt = function (r, a) { return n1(r * Math.cos(a)) + " " + n1(r * Math.sin(a)); };
      for (var i = 0; i < n; i++) {
        var a = i * w;
        d += (i ? "L" : "M") + pt(R * 0.78, a - 0.3 * w) + "L" + pt(R, a - 0.16 * w) + "L" + pt(R, a + 0.16 * w) + "L" + pt(R * 0.78, a + 0.3 * w);
      }
      var base = "translate(" + n1(b.w / 2) + " " + n1(b.h / 2) + ")";
      return '<g data-spin="45" data-base="' + base + '" transform="' + base + '"><path class="' + (p.key ? "pane" : "sil") + '" d="' + d + 'Z"/></g>' +
        dot(b.w / 2, b.h / 2, R * 0.48, (p.key ? "hi" : "ic") + " paper") + (p.icon ? icon(p.icon, b.w / 2 - R * 0.3, b.h / 2 - R * 0.3, R * 0.6, c.hi) : "");
    },
    // Repositories as cards, two by three, each pulled.
    repos: function (b, p, c) {
      var g = 18, cw = (b.w - g) / 2, ch = (b.h - g * 2) / 3, s = "";
      for (var i = 0; i < 6; i++) {
        var x = (i % 2) * (cw + g), y = Math.floor(i / 2) * (ch + g);
        s += rect(x, y, cw, ch, 16, p.key ? "pane" : "sil") + icon("brand-github", x + 16, y + 16, 44, "ic") + line(x + 76, y + 30, x + cw - 20, y + 30, "mid") + line(x + 76, y + 48, x + cw - 48, y + 48, "mid") +
          icon("download", x + cw - 46, y + ch - 44, 30, c.hi, 2.5);
      }
      return s;
    },
    // A ring with a small tile for each of `icons`, round whatever stands at
    // its middle.
    orbit: function (b, p) {
      var cx = b.w / 2, cy = b.h / 2, R = Math.min(b.w, b.h) / 2 - 52, n = p.icons.length;
      var s = '<circle class="mid dash" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(R) + '"/>';
      p.icons.forEach(function (name, i) {
        var a = -Math.PI / 2 + (i + 0.5) / n * Math.PI * 2, x = cx + R * Math.cos(a) - 50, y = cy + R * Math.sin(a) - 50;
        s += rect(x, y, 100, 100, 22, "sil") + icon(name, x + 26, y + 26, 48, "ic");
      });
      return s;
    },
    // A staircase of `n` steps rising to the right, for tiles to stand on:
    // each tread is the box's width over n; the lowest is 52 above the
    // box's foot and the highest a tile and 22 under its top (`tile`, the
    // tile's size, 120 unless given), room for a tile on it and its caption
    // under it.
    stairs: function (b, p) {
      var n = p.n || 4, tw = b.w / n, low = CAP + 12, rise = (b.h - low - 22 - (p.tile || TILE)) / (n - 1), d = "M0 " + b.h + "V" + (b.h - low);
      for (var i = 0; i < n; i++) d += "H" + n1((i + 1) * tw) + (i < n - 1 ? "V" + n1(b.h - low - (i + 1) * rise) : "");
      return '<path class="sil" d="' + d + "V" + b.h + 'Z"/>';
    },
    // A panel of people.
    people: function (b, p) {
      var s = rect(0, 0, b.w, b.h, 18, p.key ? "pane" : "sil"), cw = b.w / 2, ch = (b.h - 24) / 3;
      for (var i = 0; i < 6; i++) s += icon("user", (i % 2) * cw + cw / 2 - 26, 12 + Math.floor(i / 2) * ch + ch / 2 - 26, 52, "ic");
      return s;
    },
    // The logistic curve on bare axes, from 0 to 1: growth without a limit
    // leaves it (dotted), and points lie about it. Under the pointer the
    // two grow in the order of their history: the dotted line rises and
    // leaves, then the curve is traced and bends under its cap, the points
    // coming as it passes.
    scurve: function (b, p, c) {
      var x0 = Math.max(62, Math.round(3 * FS * MONO + 26)), y0 = b.h - 10, w = b.w - x0 - 22, h = y0 - 34, top = 0.88, exp = "", P = [], s = "";
      var L = function (t) { return top / (1 + Math.exp(-(t - 0.5) * 10)); }, Y = function (v) { return y0 - h * v; };
      s += '<path class="ic" d="M' + x0 + " 10V" + y0 + "H" + (b.w - 4) + "M" + (x0 - 9) + " 23L" + x0 + " 10L" + (x0 + 9) + " 23M" + (b.w - 17) + " " + (y0 - 9) + "L" + (b.w - 4) + " " + y0 + "L" + (b.w - 17) + " " + (y0 + 9) + '"/>';
      s += line(x0, Y(top), x0 + w, Y(top), "mid dash") + line(x0, Y(top / 2), x0 + w * 0.5, Y(top / 2), "mid dash");
      for (var i = 0; i <= 60; i++) P.push([x0 + w * i / 60, Y(L(i / 60))]);
      // Growth without a limit, a dotted line: one dot every 11 along it,
      // each in its turn, so that under the pointer it rises and is gone
      // off the top before the other has bent.
      var E = function (t) { return top * Math.exp((t - 0.5) * 10); }, tEnd = 0.5 + Math.log(1.08 / top) / 10, px = x0, py = Y(E(0)), run = 11;
      for (var m = 1; m <= 400; m++) {
        var tt = tEnd * m / 400, qx = x0 + w * tt, qy = Y(E(tt));
        run += Math.hypot(qx - px, qy - py); px = qx; py = qy;
        if (run >= 11) { run = 0; s += dot(qx, qy, 1.6, "fill-mu ap").replace("/>", ' style="animation-delay:' + (0.4 * m / 400).toFixed(2) + 's"/>'); }
      }
      // What was observed: each point comes as the curve reaches it.
      for (var j = 0; j < 20; j++) {
        var u = 0.04 + j * 0.048, r = Math.sin(j * 12.9898) * 43758.5453, k = (r - Math.floor(r) - 0.5) * 0.13;
        s += dot(x0 + w * u, Y(Math.min(0.98, Math.max(0.015, L(u) + k))), 5.5, (j % 2 ? c.fill : "fill-mu") + " ap").replace("/>", ' style="animation-delay:' + (0.3 + 0.95 * u).toFixed(2) + 's"/>');
      }
      // Growth with a limit: the curve is traced from 0 to its cap.
      s += '<path class="' + c.hi + ' dr" pathLength="1" style="animation-delay:.25s" d="' + smooth(P.filter(function (v, n) { return n % 3 === 0; })) + '" stroke-width="5"/>';
      return s + txt(x0 - 14, Y(top) + FS * 0.35, "1", "t-cap", "end") + txt(x0 - 14, Y(top / 2) + FS * 0.35, "0.5", "t-cap", "end") + txt(x0 - 14, y0 + FS * 0.23, "0", "t-cap", "end");
    },
    // An open folder with what stands in it: a sheet in front, its name on
    // it (`sheet`: SKILL.md, CLAUDE.md), before two more (`sides`, an icon
    // on each: a script and a template unless given), and on the folder's
    // front a mark (`icon`) and the folder's `name`. Under the pointer the
    // sheets rise out of it.
    folder: function (b, p, c) {
      var f = fitBox(b, 340, 322), body = p.key ? "pane" : "sil", sheet = (p.key ? "hi" : "ic") + " paper", sw = 3 / f.s, fs = FS / f.s;
      var t = p.sheet || "", w = Math.max(190, t.length * fs * MONO + 44), x = 170 - w / 2, y = 8, sides = p.sides || ["code", "template"], ty = y + fs * 1.22;
      var name = p.name || "", lw = 50 + (name ? 14 + name.length * fs * MONO : 0), lx = 170 - lw / 2;
      return scaled(f,
        '<path class="' + body + '" d="M50 46H124L146 68H290A14 14 0 0 1 304 82V300H36V60A14 14 0 0 1 50 46Z"/>' +
        '<g data-base="rotate(-6 170 316)" data-or="-5,170,316" data-ot="0,-20" transform="rotate(-6 170 316)">' + rect(44, 34, 150, 240, 8, sheet) + icon(sides[0], 54, 48, 34, "ic", sw) + "</g>" +
        '<g data-base="rotate(6 170 316)" data-or="5,170,316" data-ot="0,-20" transform="rotate(6 170 316)">' + rect(146, 34, 150, 240, 8, sheet) + icon(sides[1], 252, 48, 34, "ic", sw) + "</g>" +
        '<g data-ot="0,-30">' + rect(x, y, w, 240, 8, sheet) + (t ? txt(x + 22, ty, t, "t-code" + c.tk, null, fs) : "") +
        '<path class="mid" d="M' + n1(x + 22) + " " + n1(ty + 24) + "h34M" + n1(x + 22) + " " + n1(ty + 66) + "h" + n1((w - 44) * 0.82) + "M" + n1(x + 22) + " " + n1(ty + 87) + "h" + n1((w - 44) * 0.6) + "M" + n1(x + 22) + " " + n1(ty + 108) + 'h34"/><path class="' + c.hi + '" d="M' + n1(x + 22) + " " + n1(ty + 45) + "h" + n1((w - 44) * 0.5) + '"/></g>' +
        '<path class="' + body + '" d="M24 190H316L308 302A14 14 0 0 1 294 316H46A14 14 0 0 1 32 302Z"/>' +
        icon(p.icon || "folder", lx, 229, 50, c.hi, sw) + (name ? txt(lx + 64, 254 + fs * 0.35, name, "t-code" + c.tk, null, fs) : ""));
    },
    // What a skill gives each time: three pictures of one make, each its own.
    set: function (b, p, c) {
      var g = 22, h = (b.h - 2 * g) / 3, s = "", z = h - 28, pw = Math.round(z * 1.34), px = b.w - 14 - pw, tw = px - 50;
      for (var i = 0; i < 3; i++) {
        var y = i * (h + g), py = y + 14, fy = py + z - 12, m = y + h / 2;
        s += '<g class="pop" style="animation-delay:' + (0.12 + i * 0.16).toFixed(2) + 's">' + rect(0, y, b.w, h, 16, p.key ? "pane" : "sil") + line(26, m - 20, 26 + tw * [0.86, 0.66, 0.76][i], m - 20, "ic", 8) + line(26, m + 6, 26 + tw * [0.6, 0.8, 0.5][i], m + 6, "mid") + line(26, m + 26, 26 + tw * [0.44, 0.5, 0.66][i], m + 26, "mid");
        s += rect(px, py, pw, z, 10, "glass");
        if (i === 0) s += dot(px + pw * 0.68, py + z * 0.34, z * 0.13, c.hi) + '<path class="' + c.hi + '" d="M' + (px + 10) + " " + n1(fy) + "C" + n1(px + pw * 0.3) + " " + n1(fy - z * 0.5) + " " + n1(px + pw * 0.5) + " " + n1(fy - z * 0.5) + " " + n1(px + pw - 10) + " " + n1(fy - z * 0.12) + '"/>';
        else if (i === 1) s += '<path class="' + c.hi + '" d="M' + (px + 10) + " " + n1(fy) + "L" + n1(px + pw * 0.34) + " " + n1(py + z * 0.24) + "L" + n1(px + pw * 0.52) + " " + n1(py + z * 0.56) + "L" + n1(px + pw * 0.66) + " " + n1(py + z * 0.38) + "L" + n1(px + pw - 10) + " " + n1(fy) + '"/>';
        else s += '<path class="' + c.hi + '" d="M' + (px + 10) + " " + n1(py + z * 0.42) + "q" + n1((pw - 20) / 8) + " " + n1(-z * 0.2) + " " + n1((pw - 20) / 4) + " 0t" + n1((pw - 20) / 4) + " 0t" + n1((pw - 20) / 4) + " 0t" + n1((pw - 20) / 4) + " 0M" + (px + 10) + " " + n1(py + z * 0.7) + "q" + n1((pw - 20) / 8) + " " + n1(-z * 0.2) + " " + n1((pw - 20) / 4) + " 0t" + n1((pw - 20) / 4) + " 0t" + n1((pw - 20) / 4) + " 0t" + n1((pw - 20) / 4) + ' 0"/>';
        s += "</g>";
      }
      return s;
    },
    // A desk monitor, its screen in two: at the left an agent's session
    // (what was asked, the command `cmd` in it where given, and its steps),
    // at the right the page that came of it, with the mark of what makes it
    // again by itself at its corner. Its anchors `left` and `right` are over
    // the middles of the two halves, for callouts. Under the pointer the
    // steps come one by one, the mark turns and the page's bars grow.
    monitor: function (b, p, c, q) {
      var cls = p.key ? "pane" : "sil", w = b.w, h = b.h - 64, m = 18, ix = m, iy = m, iw = w - 2 * m, ih = h - 2 * m, dx = ix + Math.round(iw * 0.5);
      var s = '<path class="' + cls + '" d="M' + n1(w / 2 - 30) + " " + (h - 2) + "L" + n1(w / 2 - 40) + " " + (b.h - 14) + "H" + n1(w / 2 + 40) + "L" + n1(w / 2 + 30) + " " + (h - 2) + 'Z"/>' + rect(w / 2 - 116, b.h - 16, 232, 16, 8, cls);
      s += rect(0, 0, w, h, 24, cls) + rect(ix, iy, iw, ih, 10, (p.key ? "hi" : "mid") + " paper");
      // The session.
      var lx = ix + 24, lw = dx - 30 - lx;
      s += BODY.session({ x: lx, y: iy + 22, w: lw, h: ih - 44 }, p, c);
      // The page, and at its corner the mark of what made it again by itself.
      var px = dx + 36, pw = ix + iw - 26 - px, py = iy + 40, cy = py + 62, chh = Math.min(120, ih * 0.36), bw = (pw * 0.62 - 3 * 12) / 4, bx = ix + iw - 46, by = iy + 46;
      s += line(px, py, px + pw * 0.5, py, "ic", 9) + line(px, py + 28, px + pw * 0.66, py + 28, "mid");
      s += line(px, cy + chh, px + pw * 0.62 + 8, cy + chh, "ic");
      [0.36, 0.56, 0.74, 1].forEach(function (v, k) { s += rect(px + 4 + k * (bw + 12), cy + chh - (chh - 6) * v, bw, (chh - 6) * v, 5, c.hi + (k === 3 ? c.wash : "") + " gr").replace("/>", ' style="animation-delay:' + (k * 0.09).toFixed(2) + 's"/>'); });
      s += rows(px, cy + chh + 34, pw, [0.92, 0.7, 0.84, 0.5], 28, "mid", iy + ih - 18);
      s += line(dx, iy, dx, iy + ih, "mid") + dot(bx, by, 28, cls) + '<g class="turn">' + icon("refresh", bx - 17, by - 17, 34, c.hi) + "</g>";
      q.anchors = { top: [w / 2, 0], left: [ix + iw / 4, 0], right: [ix + iw * 0.75, 0] };
      return s;
    },
    // A pegboard, for things to hang on (give each `peg: true`): `rows`
    // names its rows, in a column at its left.
    pegboard: function (b, p) {
      var R = p.rows || [], n = 1, g = 42, d = "", s = rect(0, 0, b.w, b.h, 22, "sil");
      R.forEach(function (t) { n = Math.max(n, t.length); });
      var lw = R.length ? Math.round(n * FS * MONO + 64) : 0;
      for (var y = (b.h % g) / 2 + g / 2; y < b.h - 8; y += g) for (var x = lw + g * 0.75; x < b.w - 12; x += g) d += "M" + n1(x) + " " + n1(y) + "h.01";
      s += '<path class="lo" d="' + d + '" stroke-width="5"/>';
      if (lw) s += line(lw, 0, lw, b.h, "lo");
      R.forEach(function (t, i) {
        if (i) s += line(0, b.h * i / R.length, b.w, b.h * i / R.length, "lo");
        s += txt(32, b.h * (i + 0.5) / R.length + FS * 0.35, t, "t-cap");
      });
      return s;
    },
    // A plug on its cable.
    plug: function (b, p) {
      var f = fitBox(b, 120, 172), cls = p.key ? "pane" : "sil";
      return scaled(f, rect(37, 4, 12, 38, 4, cls) + rect(71, 4, 12, 38, 4, cls) + '<path class="ic" d="M60 120C60 152 22 138 26 170" stroke-width="' + (5 / f.s).toFixed(2) + '"/>' +
        '<path class="' + cls + '" d="M22 50A12 12 0 0 1 34 38H86A12 12 0 0 1 98 50V84C98 96 88 100 82 104L74 122H46L38 104C32 100 22 96 22 84Z"/><path class="mid" d="M44 62H76M44 78H76"/>');
    },
    // A wand and its sparks, which twinkle under the pointer; `tilt` its
    // lean in degrees (45 unless given; 0 hangs upright).
    wand: function (b, p, c) {
      var f = fitBox(b, 150, 150), cls = p.key ? "pane" : "sil", tilt = p.tilt == null ? 45 : p.tilt, S = tilt ? [[34, 36, 20], [122, 102, 16], [64, 14, 10]] : [[116, 38, 19], [34, 70, 15], [118, 108, 11]], st = "";
      var star = function (x, y, r) { var a = r * 0.28, e = r - a; return "M" + x + " " + (y - r) + "l" + a + " " + e + " " + e + " " + a + " " + (-e) + " " + a + " " + (-a) + " " + e + " " + (-a) + " " + (-e) + " " + (-e) + " " + (-a) + " " + e + " " + (-a) + "Z"; };
      S.forEach(function (v, i) { st += '<path class="' + c.hi + (p.key ? " wash" : "") + ' tw" style="animation-delay:-' + (i * 0.3).toFixed(1) + 's" d="' + star(v[0], v[1], v[2]) + '"/>'; });
      return scaled(f, '<g transform="rotate(' + tilt + ' 75 75)">' + rect(63, 22, 24, 124, 7, cls) + '<path class="ic" d="M63 50H87"/></g>' + st);
    },
    // A microphone on its stand; under the pointer, rings of sound leave it.
    mic: function (b, p) {
      var f = fitBox(b, 130, 216, 0.5, 1), cls = p.key ? "pane" : "sil";
      return scaled(f, '<g class="ring"><path class="ic" d="M11 33A62 62 0 0 0 11 95M119 33A62 62 0 0 1 119 95"/></g><g class="ring" style="animation-delay:.5s"><path class="ic" d="M-8 22A84 84 0 0 0 -8 106M138 22A84 84 0 0 1 138 106"/></g>' +
        '<path class="ic" d="M22 84v6a43 43 0 0 0 86 0v-6M65 133V196"/>' + rect(37, 6, 56, 116, 28, cls) + '<path class="mid" d="M51 46H79M51 64H79M51 82H79"/>' + rect(17, 196, 96, 18, 9, cls));
    },
    // A voice as a signal: bars of sound, which rise and fall under the
    // pointer, and an arrow on to where it goes.
    wave: function (b, p, c) {
      var H = [0.18, 0.4, 0.74, 0.46, 1, 0.6, 0.3, 0.66, 0.88, 0.42, 0.58, 0.24, 0.44, 0.16], room = b.w - 56, step = room / H.length, y = b.h / 2, s = "";
      H.forEach(function (v, i) { s += '<path class="' + c.hi + ' wv" style="animation-delay:-' + ((i * 0.23) % 1.4).toFixed(2) + 's" d="M' + n1(step / 2 + i * step) + " " + n1(y - v * b.h / 2) + "V" + n1(y + v * b.h / 2) + '" stroke-width="5"/>'; });
      return s + '<path class="ln" d="M' + n1(room + 8) + " " + n1(y) + "H" + n1(b.w - 2) + arrow(b.w - 2, y, "R") + '"/>';
    },
    // A language's mark, the same drawing wherever it stands, only its
    // colors by the image's. Python: the two snakes, one in the image's
    // color and one gray. (Drawn on the logo's 24 grid.)
    python: function (b, p) {
      var f = fitBox(b, 24, 24), k = p.key;
      return scaled(f, '<path class="' + (k ? "pane" : "sil") + '" d="M8 17V14A2 2 0 0 1 10 12H14A2 2 0 0 0 16 10V5A2 2 0 0 0 14 3H10A2 2 0 0 0 8 5V9H5A2 2 0 0 0 3 11V15A2 2 0 0 0 5 17Z"/>' +
        '<path class="' + (k ? "sil" : "glass") + '" d="M16 7V10A2 2 0 0 1 14 12H10A2 2 0 0 0 8 14V19A2 2 0 0 0 10 21H14A2 2 0 0 0 16 19V15H19A2 2 0 0 0 21 13V9A2 2 0 0 0 19 7Z"/>' +
        '<circle class="' + (k ? "fill-k" : "fill-mu") + '" cx="10.6" cy="5.9" r=".85"/><circle class="fill-mu" cx="13.4" cy="18.1" r=".85"/>');
    },
    // R: the gray ring, and the letter before it in the image's color.
    r: function (b, p) {
      var f = fitBox(b, 24, 24), k = p.key, hair = 3 / f.s, R = "M10.5 19.2v-9.7h5a2.25 2.25 0 0 1 0 4.5h-5M14.7 14l3.5 5.2";
      return scaled(f, '<path class="glass" fill-rule="evenodd" d="M2.6 10.8a9.4 6.4 0 1 0 18.8 0a9.4 6.4 0 1 0 -18.8 0ZM7 10.2a5.6 3.2 0 1 0 11.2 0a5.6 3.2 0 1 0 -11.2 0Z"/>' +
        // The letter is a band with a hairline edge; where the mark is small, a plain stroke.
        (2.7 - 2 * hair > 1.3 ? '<path class="' + (k ? "hi" : "ic") + '" d="' + R + '" stroke-width="2.7"/><path class="' + (k ? "in-pane" : "in-sil") + '" d="' + R + '" stroke-width="' + (2.7 - 2 * hair).toFixed(3) + '"/>'
          : '<path class="' + (k ? "hi" : "ic") + '" d="' + R + '" stroke-width="2.1"/>'));
    },
    // A sheet of writing, its corner folded.
    sheet: function (b, p, c) {
      var f = fitBox(b, 120, 150);
      return scaled(f, '<path class="' + (p.key ? "pane" : "sil") + '" d="M18 6H80L106 32V136A8 8 0 0 1 98 144H18A8 8 0 0 1 10 136V14A8 8 0 0 1 18 6Z"/><path class="ic" d="M80 6V32H106"/>' +
        '<path class="' + c.hi + '" d="M28 54H66" stroke-width="' + (6 / f.s).toFixed(2) + '"/><path class="mid" d="M28 76H88M28 96H78M28 116H88"/>');
    },
    // A badge on its strap, as worn: the slot it hangs by, the person's
    // photo (`bust`), the name in the key and three facts as bars. Hang it
    // from a peg (`peg: true`) and it swings under the pointer.
    // With words (`who`, the name, and `facts`, each [icon, words]) the
    // card is wider and says them.
    idcard: function (b, p, c) {
      if (p.facts) {
        var g = fitBox(b, 372, 210, 0.5, 0), k = g.s, t = rect(0, 0, 372, 210, 18, p.key ? "pane" : "sil") + rect(164, 12, 44, 9, 4.5, "ic");
        t += p.photo ? photo(22, 40, 116, 146, 12, p.photo) : rect(22, 40, 116, 146, 12, "mid paper") + bust(24, 74, 112, c, k);
        t += word(158, 76, p.who || "", "t-card t-soft", 40, k);
        p.facts.forEach(function (fa, i) { var y = 76 + (58 + i * 48) / k; t += icon(fa[0], 158, y - 26 / k, 28 / k, "ic", 3 / k) + word(158 + 40 / k, y, fa[1], "t-card t-dim", 34, k); });
        return scaled(g, t);
      }
      var f = fitBox(b, 300, 196, 0.5, 0), cls = p.key ? "pane" : "sil", s = "";
      s += rect(0, 0, 300, 196, 18, cls) + rect(128, 12, 44, 9, 4.5, "ic");
      s += p.photo ? photo(22, 46, 116, 128, 12, p.photo) : rect(22, 46, 116, 128, 12, "mid paper") + bust(24, 62, 112, c, f.s);
      s += '<path class="' + c.hi + '" stroke-width="' + (9 / f.s).toFixed(2) + '" d="M158 68H262"/>';
      [0.86, 1, 0.72].forEach(function (k, i) { var y = 106 + i * 26; s += dot(164, y, 4.5, "fill-mu") + '<path class="mid" d="M178 ' + y + "H" + n1(178 + 100 * k) + '"/>'; });
      return scaled(f, s);
    },
    // A named part of a larger thing: a card holding a figure (`of`) over
    // its `name`. Set a row of them on a `host` window.
    module: function (b, p, c) {
      if (!FIG[p.of]) throw new Error("hairline: no figure " + p.of);
      var z = Math.min(b.w - 60, b.h - FS - 74);
      return rect(0, 0, b.w, b.h, 20, p.key ? "pane" : "sil") + '<g transform="translate(' + n1((b.w - z) / 2) + ' 24)">' + FIG[p.of]({ w: z, h: z }, p, c, {}) + "</g>" + txt(b.w / 2, b.h - 30, p.name, "t-cap" + c.tk, "middle");
    },
    // A link, as an address bar: the link's mark, the names in its query
    // (`parts`, the first in the key), the rest as a bar, and a tick at its
    // end where the link has been checked (`ok`).
    url: function (b, p, c) {
      var h = Math.min(b.h, FS + 44), y = (b.h - h) / 2, m = y + h / 2, x = 84, s = rect(0, y, b.w, h, h / 2, p.key ? "pane" : "sil") + icon("link", 24, m - 22, 44, c.hi, 2.5);
      (p.parts || []).forEach(function (t, i) {
        if (i) { s += dot(x + 6, m, 3.5, "fill-mu"); x += 22; }
        s += txt(x, m + FS * 0.35, t, "t-code" + (i === 0 ? c.tk : "")); x += t.length * FS * MONO + 10;
      });
      var end = b.w - (p.ok ? 78 : 30);
      if (end - x > 40) s += line(x + 10, m, end, m, "mid", 5);
      if (p.ok) s += '<g class="st" style="animation-delay:.3s">' + dot(b.w - 40, m, 18, c.hi + c.wash) + tick(b.w - 49, m, c.hi) + "</g>";
      return s;
    },
    // A history of commits: a line of them, a branch leaving it and coming back.
    branch: function (b, p, c) {
      var f = fitBox(b, 120, 130, 0.5, 1), cls = p.key ? "pane" : "sil";
      return scaled(f, '<path class="ic" d="M38 118V12M38 96C38 78 84 84 84 62C84 42 38 46 38 30"/>' + dot(38, 118, 9, cls) + dot(38, 12, 9, cls) + dot(84, 62, 9, (p.key ? "hi" : "ic") + " paper") + dot(84, 62, 3.5, c.fill) + dot(38, 64, 9, cls));
    },
    // A key of a keyboard, `icon` on its cap; under the pointer it is pressed.
    keycap: function (b, p, c) {
      var z = Math.min(b.w, b.h), x = (b.w - z) / 2, cls = p.key ? "pane" : "sil", q = Math.round(z * 0.42);
      return rect(x, 18, z, z - 18, 30, cls) + '<g data-ot="0,10">' + rect(x + 10, 0, z - 20, z - 34, 24, cls) + icon(p.icon || "command", x + (z - q) / 2, (z - 34 - q) / 2, q, c.hi) + "</g>";
    },
    // Repositories on this machine, each pulled: a row for each, a tick as
    // it is done (they come one after another under the pointer).
    pulled: function (b, p, c) {
      var n = p.n || 3, g = 18, h = (b.h - g * (n - 1)) / n, s = "";
      for (var i = 0; i < n; i++) {
        var y = i * (h + g), m = y + h / 2;
        s += rect(0, y, b.w, h, 16, p.key ? "pane" : "sil") + icon("folder", 22, m - 24, 48, "ic") + line(92, m, 92 + (b.w - 190) * [0.9, 0.62, 0.76][i % 3], m, "mid", 5) +
          '<g class="st" style="animation-delay:' + (0.2 + i * 0.45).toFixed(2) + 's">' + dot(b.w - 40, m, 18, c.hi + c.wash) + tick(b.w - 49, m, c.hi) + "</g>";
      }
      return s;
    },
    // Three small drawings for the parts of an app that builds surveys:
    // blocks to arrange, a page as rendered, and a table of answers.
    blocks: function (b, p, c) {
      var h = (b.h - 24) / 3, s = "";
      for (var i = 0; i < 3; i++) {
        var y = i * (h + 12), on = i === 1;
        s += rect(i === 1 ? 14 : 0, y, b.w - 14, h, 10, on ? c.hi + c.wash : "mid") + dot((on ? 14 : 0) + 14, y + h / 2 - 5, 2.5, "fill-mu") + dot((on ? 14 : 0) + 14, y + h / 2 + 5, 2.5, "fill-mu") + line((on ? 14 : 0) + 30, y + h / 2, (on ? 14 : 0) + 30 + (b.w - 70) * [0.7, 0.5, 0.62][i], y + h / 2, on ? c.hi : "mid", 4);
      }
      return s;
    },
    preview: function (b, p, c) {
      var s = rect(0, 0, b.w, b.h, 12, "mid paper") + line(14, 22, 14 + (b.w - 28) * 0.6, 22, "ic", 6), ch = (b.h - 96) / 2;
      for (var i = 0; i < 2; i++) { var y = 40 + i * (ch + 8); s += rect(14, y, b.w - 28, ch, 8, i ? "mid" : c.hi + c.wash) + dot(30, y + ch / 2, 6, i ? "mid" : c.hi); }
      return s + rect(b.w - 14 - 52, b.h - 38, 52, 26, 9, c.hi + c.wash);
    },
    grid: function (b, p, c) {
      var s = rect(0, 0, b.w, b.h, 10, "mid paper"), r = b.h / 4, cx = Math.round(b.w * 0.38);
      s += line(cx, 0, cx, b.h, "lo") + line(0, r, b.w, r, "mid");
      for (var i = 0; i < 4; i++) {
        if (i > 1) s += line(0, r * i, b.w, r * i, "lo");
        s += line(12, r * (i + 0.5), 12 + (cx - 24) * [0.8, 0.6, 0.9, 0.5][i], r * (i + 0.5), i ? "mid" : c.hi, 4) + line(cx + 12, r * (i + 0.5), cx + 12 + (b.w - cx - 24) * [0.7, 0.85, 0.55, 0.75][i], r * (i + 0.5), i ? "mid" : c.hi, 4);
      }
      return s;
    },
    // A question type drawn small, for a `module` card (`type`): "mc"
    // choices, "buttons", a "text" field, a "select" list, a "slider", a
    // "date", a "matrix" or "image" cards, each with its answer in the key.
    widget: function (b, p, c) {
      var W = b.w, H = b.h, t = p.type, s = "", i, y;
      if (t === "mc") {
        for (i = 0; i < 3; i++) {
          y = H * (0.2 + i * 0.3);
          s += dot(W * 0.12, y, W * 0.08, i === 1 ? c.hi : "mid") + (i === 1 ? dot(W * 0.12, y, W * 0.035, c.fill) : "") + line(W * 0.3, y, W * (0.3 + [0.48, 0.62, 0.4][i]), y, "mid", 4);
        }
      } else if (t === "buttons") {
        y = H * 0.34;
        s += rect(0, y, W, H * 0.32, 10, "mid") + line(W / 3, y, W / 3, y + H * 0.32, "mid") + line(W * 2 / 3, y, W * 2 / 3, y + H * 0.32, "mid") + rect(W / 3, y, W / 3, H * 0.32, 4, c.hi + c.wash);
        for (i = 0; i < 3; i++) s += line(W * (i / 3 + 0.08), H / 2, W * (i / 3 + 0.25), H / 2, i === 1 ? c.hi : "mid", 4);
      } else if (t === "text") {
        s += rect(0, H * 0.32, W, H * 0.36, 10, c.hi + c.wash) + line(W * 0.1, H / 2, W * 0.5, H / 2, "mid", 5) + line(W * 0.58, H * 0.4, W * 0.58, H * 0.6, "ic caret", 4);
      } else if (t === "select") {
        s += rect(0, H * 0.04, W, H * 0.28, 10, "mid") + line(W * 0.1, H * 0.18, W * 0.55, H * 0.18, "ic", 4) + '<path class="ic" d="M' + n1(W * 0.78) + " " + n1(H * 0.14) + "l" + n1(W * 0.06) + " " + n1(H * 0.07) + "l" + n1(W * 0.06) + " " + n1(-H * 0.07) + '"/>';
        s += rect(0, H * 0.4, W, H * 0.56, 10, "sil");
        for (i = 0; i < 3; i++) {
          y = H * (0.5 + i * 0.17);
          if (i === 1) s += rect(W * 0.04, y - H * 0.07, W * 0.92, H * 0.14, 6, c.hi + c.wash);
          s += line(W * 0.12, y, W * (0.12 + [0.5, 0.62, 0.42][i]), y, i === 1 ? c.hi : "mid", 4);
        }
      } else if (t === "slider") {
        y = H * 0.56;
        s += line(W * 0.06, y, W * 0.94, y, "mid", 7) + line(W * 0.06, y, W * 0.62, y, c.hi, 7);
        for (i = 0; i < 5; i++) s += line(W * (0.06 + i * 0.22), y + H * 0.16, W * (0.06 + i * 0.22), y + H * 0.23, "mid", 3);
        s += dot(W * 0.62, y, W * 0.1, c.hi + " paper") + rect(W * 0.5, H * 0.14, W * 0.24, H * 0.18, 6, c.hi + c.wash);
      } else if (t === "date") {
        s += rect(0, H * 0.04, W, H * 0.92, 10, "mid") + line(0, H * 0.26, W, H * 0.26, "mid");
        for (i = 0; i < 12; i++) {
          var cx = W * (0.16 + (i % 4) * 0.227), cy = H * (0.42 + Math.floor(i / 4) * 0.2);
          s += i === 6 ? dot(cx, cy, W * 0.085, c.hi + c.wash) + dot(cx, cy, W * 0.03, c.fill) : dot(cx, cy, W * 0.022, "fill-mid");
        }
        s += line(W * 0.3, H * 0.15, W * 0.7, H * 0.15, "ic", 4);
      } else if (t === "matrix") {
        for (var r = 0; r < 3; r++) {
          y = H * (0.2 + r * 0.3);
          s += line(0, y, W * 0.26, y, "mid", 4);
          for (var k = 0; k < 3; k++) {
            var on = k === [2, 0, 1][r], x = W * (0.46 + k * 0.22);
            s += dot(x, y, W * 0.065, on ? c.hi : "mid") + (on ? dot(x, y, W * 0.028, c.fill) : "");
          }
        }
      } else if (t === "image") {
        for (i = 0; i < 2; i++) {
          var x0 = i * W * 0.54, w = W * 0.46, top = H * 0.2, h = H * 0.6, onI = i === 0;
          s += rect(x0, top, w, h, 8, onI ? c.hi + c.wash : "glass") + dot(x0 + w * 0.68, top + h * 0.3, w * 0.1, onI ? c.hi : "ic") +
            '<path class="' + (onI ? c.hi : "ic") + '" d="M' + n1(x0 + 6) + " " + n1(top + h - 8) + "L" + n1(x0 + w * 0.38) + " " + n1(top + h * 0.45) + "L" + n1(x0 + w - 6) + " " + n1(top + h - 8) + '"/>';
        }
        s += dot(W * 0.44, H * 0.2, W * 0.07, c.hi + " paper") + tick(W * 0.405, H * 0.2, c.hi);
      } else throw new Error("hairline: no widget " + t);
      return s;
    },
    // A warning that stops a page: a dialog with its sign, its words as
    // bars, and its OK.
    alert: function (b, p, c) {
      // With words (`text`, its lines): the sign, the lines and an OK
      // button, at the picture's size.
      if (p.text) {
        var cl = p.key ? "pane" : "sil", z = 56, yy = 24, bw = 2 * FS * MONO + 72, bh = FS + 22, a = rect(0, 0, b.w, b.h, 22, cl) + icon("alert-triangle", b.w / 2 - z / 2, yy, z, c.hi);
        yy += z + 14;
        p.text.forEach(function (t) { yy += FS + 6; a += txt(b.w / 2, yy, t, "t-code", "middle"); yy += 10; });
        return a + rect(b.w / 2 - bw / 2, b.h - bh - 26, bw, bh, 14, c.hi + c.wash) + txt(b.w / 2, b.h - 26 - bh / 2 + FS * 0.35, p.ok || "OK", "t-btn" + c.tk, "middle");
      }
      var f = fitBox(b, 300, 230), cls = p.key ? "pane" : "sil";
      return scaled(f, rect(4, 4, 292, 222, 22, cls) + icon("alert-triangle", 118, 22, 64, c.hi, 3 / f.s) +
        '<path class="ic" d="M78 116H222" stroke-width="' + (7 / f.s).toFixed(2) + '"/><path class="mid" d="M58 146H242M92 166H208"/>' +
        rect(108, 184, 84, 28, 14, c.hi + c.wash) + '<path class="' + c.hi + '" d="M136 198H164"/>');
    },
    // An empty place among things in a row: room for the next one.
    slot: function (b) {
      var m = b.w / 2, n = b.h / 2;
      return rect(0, 0, b.w, b.h, 18, "mid dash") + '<path class="mid" d="M' + n1(m - 16) + " " + n1(n) + "h32M" + n1(m) + " " + n1(n - 16) + 'v32"/>';
    }
  };
  function drawFig(p, b, q) {
    if (!FIG[p.fig]) throw new Error("hairline: no figure " + p.fig);
    return FIG[p.fig](b, p, tone(p), q);
  }
  // A chip: an icon and a word, as a callout; `min` is a least width in
  // letters, so that chips in a row are equal.
  function drawChip(p, b) {
    var z = FS + 10, o = (b.w - (FS + 66 + p.name.length * FS * MONO)) / 2;
    return rect(0, 0, b.w, b.h, Math.round(b.h * 0.3), p.key ? "pane" : "sil") + icon(p.icon, 18 + o, (b.h - z) / 2, z, p.key ? "hi" : "ic", 2.5) + txt(z + 32 + o, b.h / 2 + FS * 0.35, p.name, "t-cap" + (p.key ? " t-k" : ""));
  }

  // A part's box from its cells.
  function box(G, at, span) {
    span = span || [1, 1];
    return { x: G.sx + at[0] * CELL + GUT / 2, y: G.sy + at[1] * CELL + GUT / 2, w: span[0] * CELL - GUT, h: span[1] * CELL - GUT };
  }
  function place(G, p) {
    var c;
    if (p.k === "tile") {
      // A large tile is a cell wide, and stands in a cell and a quarter.
      c = box(G, p.at, p.span || [1, p.size === "l" ? 1.25 : 1]);
      var z = p.span ? Math.min(c.w, c.h - (p.label ? CAP : 0)) : p.size === "l" ? BIG : TILE;
      return { x: c.x + c.w / 2 - z / 2, y: c.y + (c.h - z - (p.label ? CAP : 0)) / 2, w: z, h: z, foot: p.label ? CAP : 0 };
    }
    if (p.k === "chip") {
      c = box(G, p.at);
      return { x: c.x, y: c.y, w: FS + 66 + Math.max(p.name.length, p.min || 0) * FS * MONO, h: FS + 42 };
    }
    // A jigsaw piece takes its cells whole, so pieces meet.
    if (p.k === "fig" && p.fig === "piece") return { x: G.sx + p.at[0] * CELL, y: G.sy + p.at[1] * CELL, w: (p.span ? p.span[0] : 1) * CELL, h: (p.span ? p.span[1] : 1) * CELL };
    if (p.k === "layer") {
      c = box(G, [0, p.at[1]], [G.cols, 1]);
      return { x: G.sx + G.cols * CELL / 2 - LAYER_W / 2 - 44 + (p.dx || 0), y: c.y + c.h / 2 - LAYER_H / 2, w: LAYER_W, h: LAYER_H };
    }
    if (p.k === "card") {
      c = box(G, p.at, [p.span ? p.span[0] : G.cols, 1]);
      return { x: c.x, y: c.y + (c.h - CARD) / 2, w: c.w, h: CARD };
    }
    if (p.k === "timeline") return box(G, p.at, [p.span ? p.span[0] : G.cols, 1]);
    c = box(G, p.at, p.span);
    if (p.label) { c.h -= CAP; c.foot = CAP; }
    return c;
  }
  var DRAW = { tile: drawTile, win: drawWindow, card: drawCard, timeline: drawTimeline, layer: drawLayer, fig: drawFig, chip: drawChip };
  var DEPTH = { tile: 0.75, win: 0.45, card: 0.6, timeline: 0.3, layer: 0.45, fig: 0.6, chip: 0.9 };
  function depthOf(p) { return p.depth != null ? p.depth : p.key ? 1 : DEPTH[p.k]; }

  // A link: straight where the two parts face each other, else out from the
  // first part's side and turned, with round corners. It ends in a small
  // arrowhead (`head`), short of the part it points at; a caption under a
  // part is cleared.
  function link(a, b, head) {
    var ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    var G = head ? 8 : 0, P = 22, s2 = head === "both" ? 8 : 0;
    var aB = a.y + a.h + (a.foot || 0), bB = b.y + b.h + (b.foot || 0);
    var over = function (lo1, len1, c1, lo2, len2, c2) {
      // Where two ranges face: the smaller part's middle if it lies within the other, else the middle of what they share.
      var lo = Math.max(lo1, lo2), hi = Math.min(lo1 + len1, lo2 + len2);
      if (hi - lo < 2 * P) return null;
      if (c2 >= lo1 + P && c2 <= lo1 + len1 - P && len2 <= len1) return c2;
      if (c1 >= lo2 + P && c1 <= lo2 + len2 - P) return c1;
      if (c2 >= lo1 + P && c2 <= lo1 + len1 - P) return c2;
      return (lo + hi) / 2;
    };
    var d, tip, x, y;
    if (aB <= b.y || bB <= a.y) {
      x = over(a.x, a.w, ac.x, b.x, b.w, bc.x);
      if (x !== null) {
        var down = aB <= b.y, y1 = down ? aB + (a.foot ? 6 : 0) + s2 : a.y - s2, y2 = down ? b.y - G : bB + (b.foot ? 6 : 0) + G;
        d = "M" + n1(x) + " " + n1(y1) + "V" + n1(y2);
        return d + (head ? arrow(x, y2, down ? "D" : "U") : "") + (head === "both" ? arrow(x, y1, down ? "U" : "D") : "");
      }
    }
    if (a.x + a.w <= b.x || b.x + b.w <= a.x) {
      y = over(a.y, a.h, ac.y, b.y, b.h, bc.y);
      var right = a.x + a.w <= b.x, x1 = right ? a.x + a.w + s2 : a.x - s2, x2 = right ? b.x - G : b.x + b.w + G;
      if (y !== null) {
        d = "M" + n1(x1) + " " + n1(y) + "H" + n1(x2);
        return d + (head ? arrow(x2, y, right ? "R" : "L") : "") + (head === "both" ? arrow(x1, y, right ? "L" : "R") : "");
      }
      return turn(x1, ac.y, x2, bc.y, true) + (head ? arrow(x2, bc.y, right ? "R" : "L") : "");
    }
    var dn = bc.y > ac.y, ya = dn ? aB + (a.foot ? 6 : 0) : a.y, yb = dn ? b.y - G : bB + (b.foot ? 6 : 0) + G;
    return turn(ac.x, ya, bc.x, yb, false) + (head ? arrow(bc.x, yb, dn ? "D" : "U") : "");
  }
  function arrow(x, y, dir) {
    var a = 9, v = { R: [-a, -a, -a, a], L: [a, -a, a, a], D: [-a, -a, a, -a], U: [-a, a, a, a] }[dir];
    return "M" + n1(x + v[0]) + " " + n1(y + v[1]) + "L" + n1(x) + " " + n1(y) + "L" + n1(x + v[2]) + " " + n1(y + v[3]);
  }
  function turn(x1, y1, x2, y2, across) {
    var r = 16, sx = Math.sign(x2 - x1) || 1, sy = Math.sign(y2 - y1) || 1;
    if (across) {
      var mx = (x1 + x2) / 2, rr = Math.min(r, Math.abs(y2 - y1) / 2, Math.abs(mx - x1));
      return "M" + n1(x1) + " " + n1(y1) + "H" + n1(mx - sx * rr) + "Q" + n1(mx) + " " + n1(y1) + " " + n1(mx) + " " + n1(y1 + sy * rr) + "V" + n1(y2 - sy * rr) + "Q" + n1(mx) + " " + n1(y2) + " " + n1(mx + sx * rr) + " " + n1(y2) + "H" + n1(x2);
    }
    var my = (y1 + y2) / 2, rv = Math.min(r, Math.abs(x2 - x1) / 2, Math.abs(my - y1));
    return "M" + n1(x1) + " " + n1(y1) + "V" + n1(my - sy * rv) + "Q" + n1(x1) + " " + n1(my) + " " + n1(x1 + sx * rv) + " " + n1(my) + "H" + n1(x2 - sx * rv) + "Q" + n1(x2) + " " + n1(my) + " " + n1(x2) + " " + n1(my + sy * rv) + "V" + n1(y2);
  }

  // ---- An image. ----
  function render(spec, host, opts) {
    injectStyle();
    opts = opts || {};
    var G = geometry(spec), W = G.W, H = G.H, lg = scale(spec);
    var root = document.createElement("div");
    root.className = "hl k-" + spec.key + (lg ? " lg" : "") + (opts.dark ? " dark" : "");
    var parts = spec.items.map(function (p) { return { p: p, b: place(G, p), z: depthOf(p) }; });
    var byId = {};
    parts.forEach(function (q) { if (q.p.id) byId[q.p.id] = q; });
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(spec.label || [spec.lead].concat(spec.title, spec.sub, spec.tag, spec.what).filter(Boolean).join(" ")) + '">' +
      '<rect class="ground" width="' + W + '" height="' + H + '"/><g class="hl-words"></g><g class="hl-links"></g>';
    // Behind first, the key last, so it stands over the rest.
    // (`z` sets a part's place in the pile where it should differ from its depth.)
    var pile = function (q) { return q.p.z != null ? q.p.z : q.z; };
    parts.slice().sort(function (a, b) { return pile(a) - pile(b); }).forEach(function (q) {
      var p = q.p, f = DRAW[p.k];
      if (!f) throw new Error("hairline: no part " + p.k);
      var body = f(p, q.b, q), cap = p.k === "tile" || p.k === "win" || p.k === "fig" ? caption(p, q.b) : "";
      svg += '<g class="hl-part" data-id="' + (p.id || "") + '" transform="translate(' + q.b.x + " " + q.b.y + ')">' + (p.peg ? line(q.b.w / 2, -22, q.b.w / 2, (p.drop || 0) * q.b.h - 2, "ic") + dot(q.b.w / 2, -26, 6, "fill-mu") : "") + (p.key ? '<g class="forward">' + body + "</g>" + (q.over || "") : p.dim ? '<g class="dim">' + body + "</g>" : body) + cap + "</g>";
    });
    root.innerHTML = svg + "</svg>";
    host.appendChild(root);
    if (G.words) words(spec, root.querySelector(".hl-words"), G);

    var linkEl = root.querySelector(".hl-links");
    var links = (spec.links || []).map(function (l) {
      if (!byId[l[0]] || !byId[l[1]]) throw new Error("hairline: no part " + (byId[l[0]] ? l[1] : l[0]) + " for a link");
      var el = document.createElementNS(NS, "path");
      el.setAttribute("class", l[2] === "drop" ? "hi dash" : l[2] === "dots" ? "ln dash" : l[2] === "flow" || l[2] === "over" ? "ln flow" : l[2] === "cable" ? "ln flow rev" : "ln");
      linkEl.appendChild(el);
      return { a: byId[l[0]], b: byId[l[1]], drop: l[2] === "drop" ? l[3] : null, over: l[2] === "over" ? l[3] || 110 : 0, cable: l[2] === "cable", dots: l[2] === "dots", to: l[2] === "dots" && l[3] || "top", head: l[2] === "plain" || l[2] === "dots" ? false : l[2] === "both" ? "both" : true, el: el };
    });
    // What turns with the pointer: a turbine's blades, a gear.
    var spins = [].map.call(root.querySelectorAll("[data-spin]"), function (el) { return { el: el, k: +el.getAttribute("data-spin"), base: el.getAttribute("data-base") }; });
    var groups = {};
    [].forEach.call(root.querySelectorAll(".hl-part"), function (g) { groups[g.getAttribute("data-id")] = g; });

    // What opens under the pointer (a folder's sheets rise): each is moved
    // from its place (`data-base`) by a turn (`data-or`: degrees, about x y)
    // and a shift (`data-ot`: x, y), by how far the image is open.
    var opens = [].map.call(root.querySelectorAll("[data-ot]"), function (el) {
      var r = el.getAttribute("data-or");
      return { el: el, base: el.getAttribute("data-base") || "", t: el.getAttribute("data-ot").split(",").map(Number), r: r ? r.split(",").map(Number) : null };
    });
    // `wind` and `lift` are where the pointer is over the image (-1 to 1),
    // `open` how far the image has opened to it (0 to 1), and `swing` the
    // angle, in degrees, of what hangs from a peg.
    // A write of the value already there still costs the browser a style pass and a repaint, so each frame writes only what differs from the last.
    var put = function (el, k, v) {
      var was = el.__hl || (el.__hl = {});
      if (was[k] !== v) { was[k] = v; el.setAttribute(k, v); }
    };
    function draw(wind, lift, open, swing) {
      open = open || 0; swing = swing || 0;
      parts.forEach(function (q, i) {
        q.dx = -wind * 32 * q.z; q.dy = -lift * 16 * q.z;
        var g = groups[q.p.id || ""];
        if (g) put(g, "transform", "translate(" + n1(q.b.x + q.dx) + " " + n1(q.b.y + q.dy) + ")" + (q.p.peg ? " rotate(" + n1(swing * (0.75 + 0.5 * ((i * 0.618) % 1))) + " " + n1(q.b.w / 2) + " -26)" : ""));
      });
      opens.forEach(function (o) {
        put(o.el, "transform", o.base + (o.r ? " rotate(" + n1(o.r[0] * open) + " " + o.r[1] + " " + o.r[2] + ")" : "") + " translate(" + n1(o.t[0] * open) + " " + n1(o.t[1] * open) + ")");
      });
      links.forEach(function (l) {
        var A = moved(l.a), B = moved(l.b);
        if (l.drop) {
          var pa = layerPoint(l.drop[0], l.drop[1]);
          put(l.el, "d", "M" + n1(A.x + pa.x) + " " + n1(A.y + pa.y + 10) + "L" + n1(B.x + pa.x) + " " + n1(B.y + pa.y - 10));
        } else if (l.cable) {
          // A cable hangs between two figures' ports.
          var u = l.a.anchors.port, v = l.b.anchors.port, x1 = A.x + u[0], y1 = A.y + u[1], x2 = B.x + v[0], y2 = B.y + v[1], sag = 46 + Math.abs(x2 - x1) * 0.25;
          put(l.el, "d", "M" + n1(x1) + " " + n1(y1) + "C" + n1(x1 + (x2 - x1) * 0.2) + " " + n1(y1 + sag) + " " + n1(x1 + (x2 - x1) * 0.75) + " " + n1(y2 + sag) + " " + n1(x2) + " " + n1(y2));
        } else if (l.over) {
          // An arc over what lies between, from the top of one part to the
          // top of the other, `over` above the higher of the two (a page
          // skipped).
          var ox1 = A.x + A.w / 2, oy1 = A.y - 8, ox2 = B.x + B.w / 2, oy2 = B.y - 10, top = Math.min(A.y, B.y) - l.over * 4 / 3;
          put(l.el, "d", "M" + n1(ox1) + " " + n1(oy1) + "C" + n1(ox1) + " " + n1(top) + " " + n1(ox2) + " " + n1(top) + " " + n1(ox2) + " " + n1(oy2) + arrow(ox2, oy2, "D"));
        } else if (l.dots && l.b.anchors && l.b.anchors[l.to]) {
          // A callout's leader drops from it to the top of what it is about
          // (or to another of its anchors, named after "dots").
          var tp = l.b.anchors[l.to], tx = B.x + tp[0];
          put(l.el, "d", "M" + n1(Math.min(Math.max(tx, A.x + 24), A.x + A.w - 24)) + " " + n1(A.y + A.h + 4) + "L" + n1(tx) + " " + n1(B.y + tp[1] - 6));
        } else put(l.el, "d", link(A, B, l.head));
      });
      spins.forEach(function (t) { put(t.el, "transform", t.base + " rotate(" + n1(wind * t.k) + ")"); });
    }
    function moved(q) { return { x: q.b.x + (q.dx || 0), y: q.b.y + (q.dy || 0), w: q.b.w, h: q.b.h, foot: q.b.foot }; }
    draw(0, 0, 0, 0);
    return { root: root, draw: draw };
  }

  // The words: a lead over the title, and the title at the largest size at
  // which its longest line fits; a chip (`tag`) and a line (`what`) under
  // it only where a spec asks for them. Beside the stage, the block is
  // centered on the canvas's middle. On top, the title is one line, a mark
  // (the product's own, a figure) before it and the chip after it. In a
  // scene, the block stands in the corner `words` names ("nw", "ne", "sw",
  // "se"), `inset` in from it, and reads from the right in an east corner.
  var TOP_SIZES = [112, 96, 84], SCENE_SIZES = [136, 120, 108, 96];
  // A title with small words (a lead over it, a sub after it) is set at 0.9 of its sizes, and the lead at 0.66 of its size and the sub at 0.7, so the two sizes read as one name without a jump between them.
  var PAIR = 0.9, LEAD = 0.66, SUB = 0.7, LANG = 88, LANG_Y = 28;
  // The signs a tile in the corner can hold besides a language's.
  var BADGES = {
    github: function (z) { return icon("brand-github", z * 0.04, z * 0.04, z * 0.92, "hi", 4); },
    shell: function (z) { return icon("terminal", z * 0.02, z * 0.02, z * 0.96, "hi", 5); },
    claude: function (z) { return '<path class="fill-claude" transform="translate(' + n1(z * 0.14) + " " + n1(z * 0.14) + ") scale(" + (z * 0.72 / 24).toFixed(4) + ')" d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/>'; }
  };
  function words(spec, g, G) {
    var top = G.words === "top", scene = G.words === "scene", corner = scene ? spec.words || "nw" : "", east = corner.charAt(1) === "e", inset = spec.inset || [0, 0];
    var s = "", lines = top ? [spec.title.join(" ")] : spec.title, mark = spec.mark, end = east ? ' text-anchor="end"' : "";
    // The product's mark: on top, before the title; elsewhere, large over
    // the title (`size` its height, 300 unless given), as a logo over its
    // name.
    var MH = mark && !top ? mark.size || 300 : 0, MW = Math.round(MH * 0.91);
    if (mark) {
      if (!FIG[mark.fig]) throw new Error("hairline: no figure " + mark.fig);
      var mp = { key: true, inner: mark.inner };
      s += top ? '<g transform="translate(' + COL_X + ' 50)">' + FIG[mark.fig]({ w: 126, h: 138 }, mp, tone(mp), {}) + "</g>"
        : '<g class="t-mark">' + FIG[mark.fig]({ w: MW, h: MH }, mp, tone(mp), {}) + "</g>";
    }
    if (spec.lead) s += '<text class="t-lead"' + end + ">" + esc(spec.lead) + "</text>";
    lines.forEach(function (t) { s += '<text class="t-title"' + end + ">" + esc(t) + "</text>"; });
    if (spec.sub) s += '<text class="t-sub"' + end + ">" + esc(spec.sub) + "</text>";
    var TH = TAG + 24, TP = TAG > 28 ? 28 : 20;
    if (spec.tag) s += '<rect class="tag" height="' + TH + '" rx="' + Math.round(TH * 0.27) + '"/><text class="t-tag">' + esc(spec.tag) + "</text>";
    if (spec.what) s += '<text class="t-what">' + esc(spec.what) + "</text>";
    // A sign of what the thing is, in a tile of its own at the canvas's top
    // right corner (the top left where the words stand in the north-east),
    // apart from the words, so it reads as a sign and not as a word of the
    // name: set after the title, "Conjoint Surveys R" read as one name.
    // `lang` ("r", "python") is the language a package is written in, its
    // mark the engine's figure; `badge` is any other: "github" (GitHub's
    // mark), "shell" (a prompt), "claude" (Claude's mark, in its own clay).
    var sign = spec.badge || spec.lang;
    if (sign) {
      var LX = corner === "ne" ? LANG_Y : G.W - LANG_Y - LANG, inner, z = LANG - 20;
      if (FIG[sign] && (sign === "r" || sign === "python")) inner = FIG[sign]({ w: z, h: z }, { key: true }, tone({ key: true }), {});
      else if (BADGES[sign]) inner = BADGES[sign](z);
      else throw new Error("hairline: no sign " + sign);
      s += '<g class="t-lang" transform="translate(' + LX + " " + LANG_Y + ')">' + rect(0, 0, LANG, LANG, 22, "mid paper") + '<g transform="translate(10 10)">' + inner + "</g></g>";
    }
    g.innerHTML = s;
    var titles = g.querySelectorAll(".t-title"), sizes = top ? TOP_SIZES : scene ? SCENE_SIZES : SIZES;
    if (spec.lead || spec.sub) sizes = sizes.map(function (z) { return Math.round(z * PAIR); });
    var size = sizes[sizes.length - 1];
    var tx = top ? COL_X + (mark ? 150 : 0) : G.words === "right" ? 736 : east ? G.W - COL_X - inset[0] : COL_X + inset[0];
    var room = top ? G.W - COL_X - tx : spec.room || (scene ? 600 : COL_W);
    // On top, the chip stands after the title, in the same line's room.
    var tag0 = g.querySelector(".t-tag");
    if (top && tag0 && TAG > 28) room -= tag0.getComputedTextLength() + 2 * TP + 36;
    var lang = g.querySelector(".t-lang");
    // and the chip ends 40 short of the language's tile.
    if (top && lang) room = Math.min(room, LX - 40 - tx - (tag0 && TAG > 28 ? tag0.getComputedTextLength() + 2 * TP + 36 : 0));
    // `sub`: the words after the title, at 0.6 of its size: on top they
    // follow it in its line, and the title's size allows for them.
    var sub = g.querySelector(".t-sub");
    for (var i = 0; i < sizes.length; i++) {
      var fits = true, sw = 0;
      if (top && sub) { sub.style.fontSize = Math.round(sizes[i] * SUB) + "px"; sw = sub.getComputedTextLength() + Math.round(sizes[i] * 0.22); }
      [].forEach.call(titles, function (t) { t.setAttribute("font-size", sizes[i]); if (t.getComputedTextLength() + sw > room) fits = false; });
      if (fits) { size = sizes[i]; break; }
    }
    [].forEach.call(titles, function (t) { t.setAttribute("font-size", size); t.setAttribute("x", tx + (east ? 5 : -5)); });
    var lead = g.querySelector(".t-lead"), tt = g.querySelector(".t-tag"), r = g.querySelector(".tag"), w = g.querySelector(".t-what"), tw = tt ? tt.getComputedTextLength() : 0;
    if (lead) lead.setAttribute("x", tx);
    // Beside a stage or in a scene the lead takes its share of the title's size, and less only where it would not fit its room; never under 52.
    var ls = 52;
    if (lead && !top) {
      ls = Math.max(52, Math.round(size * LEAD));
      lead.style.fontSize = ls + "px";
      var ll = lead.getComputedTextLength();
      if (ll > room) { ls = Math.max(52, Math.floor(ls * room / ll)); lead.style.fontSize = ls + "px"; }
    }
    if (top) {
      // One line, its middle on the mark's.
      var base = spec.lead ? 190 : 120 + Math.round(size * 0.34);
      if (lead) {
        // The lead's foot a little over the title's capitals.
        ls = Math.max(52, Math.round(size * LEAD));
        lead.style.fontSize = ls + "px";
        lead.setAttribute("y", base - Math.round(size * 0.74) - Math.round(ls * 0.24));
      }
      titles[0].setAttribute("y", base);
      if (sub) {
        sub.style.fontSize = Math.round(size * SUB) + "px";
        sub.setAttribute("x", tx + titles[0].getComputedTextLength() + Math.round(size * 0.22)); sub.setAttribute("y", base);
      }
      var cx = tx + titles[0].getComputedTextLength() + (TAG > 28 ? 36 : 30), cy = base - Math.round(size * 0.3);
      if (tt) {
        r.setAttribute("x", cx); r.setAttribute("y", cy - TH / 2); r.setAttribute("width", tw + 2 * TP);
        tt.setAttribute("x", cx + TP); tt.setAttribute("y", cy + Math.round(TAG * 0.36));
      }
      return;
    }
    var ss = 0;
    if (sub) {
      ss = Math.max(52, Math.round(size * SUB));
      sub.style.fontSize = ss + "px";
      var sl = sub.getComputedTextLength();
      if (sl > room) { ss = Math.max(52, Math.floor(ss * room / sl)); sub.style.fontSize = ss + "px"; }
      sub.setAttribute("x", tx);
    }
    var subH = sub ? Math.round(ss * 1.4) : 0;
    var meta = tt || w, leadH = lead ? Math.round(ls * 1.35) : 0, step = Math.round(size * 1.0), metaH = meta ? TH : 0, gap = meta ? 34 : 0;
    var total = leadH + titles.length * step + subH + gap + metaH - (meta ? 0 : Math.round(size * 0.2)) + (MH ? MH + 26 : 0);
    var y = !scene ? Math.round(G.H / 2 - total / 2) : corner.charAt(0) === "s" ? G.H - 72 - inset[1] - total : 72 + inset[1];
    if (MH) { g.querySelector(".t-mark").setAttribute("transform", "translate(" + (east ? tx - MW + 14 : tx - 14) + " " + y + ")"); y += MH + 26; }
    if (lead) { lead.setAttribute("y", y + Math.round(ls * 0.88)); y += leadH; }
    [].forEach.call(titles, function (t) { t.setAttribute("y", y + Math.round(size * 0.76)); y += step; });
    if (sub) { sub.setAttribute("y", y + Math.round(ss * 0.9)); y += subH; }
    if (!meta) return;
    y += gap;
    var mid = y + metaH / 2, x = tx + (east ? 0 : 2);
    if (tt) {
      r.setAttribute("x", east ? x - tw - 2 * TP : x); r.setAttribute("y", y); r.setAttribute("width", tw + 2 * TP);
      tt.setAttribute("x", (east ? x - tw - 2 * TP : x) + TP); tt.setAttribute("y", mid + Math.round(TAG * 0.36));
      x += (east ? -1 : 1) * (tw + 2 * TP + 22);
    }
    if (w && !east) {
      // The line shrinks to stay in the column.
      var left = tx + room - x, len = w.getComputedTextLength();
      if (len > left) w.style.fontSize = Math.max(24, Math.floor(34 * left / len)) + "px";
      w.setAttribute("x", x); w.setAttribute("y", mid + 12);
    }
  }

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }

  // ---- Live in a listing: the pointer over the image moves its parts. ----
  function live(img, spec) {
    var holder = document.createElement("div");
    holder.className = "hl-live";
    img.replaceWith(holder);
    // The page's appearance: Quarto's body class, an html class or
    // data-theme, else the system's.
    var scheme = window.matchMedia("(prefers-color-scheme: dark)");
    var dark = function () {
      var bd = document.body, h = document.documentElement;
      if (bd.classList.contains("quarto-dark") || h.classList.contains("dark") || h.getAttribute("data-theme") === "dark") return true;
      if (bd.classList.contains("quarto-light") || h.classList.contains("light") || h.getAttribute("data-theme") === "light") return false;
      return scheme.matches;
    };
    var bn = render(spec, holder, { dark: dark() });
    var follow = function () { bn.root.classList.toggle("dark", dark()); };
    [document.body, document.documentElement].forEach(function (el) {
      new MutationObserver(follow).observe(el, { attributes: true, attributeFilter: ["class", "data-theme"] });
    });
    if (scheme.addEventListener) scheme.addEventListener("change", follow);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A listing's card has a link stretched over the whole of it, so the
    // pointer is heard on the card, never on the image's own link (which
    // lies under the stretched one and hears nothing). Anywhere on the card
    // the image opens and runs; its parts follow the pointer only while the
    // pointer is over the image itself.
    var card = holder.closest(".quarto-post, .quarto-grid-item, .card") || holder.closest("a") || holder;
    // Three springs (where the pointer is, twice, and how far the image is
    // open to it) and a pendulum: what hangs from a peg swings as the image
    // is pushed about, and comes to rest.
    var wind = 0, windV = 0, lift = 0, liftV = 0, open = 0, openV = 0, swing = 0, swingV = 0, toWind = 0, toLift = 0, toOpen = 0, last = null, frame = null, STIFF = 90, DAMP = 13;
    function step(now) {
      frame = null;
      var dt = last === null ? 0 : Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (var i = 0; i < 2; i++) {
        var h = dt / 2, push = STIFF * (toWind - wind) - DAMP * windV;
        windV += push * h; wind += windV * h;
        liftV += (STIFF * (toLift - lift) - DAMP * liftV) * h; lift += liftV * h;
        openV += (70 * (toOpen - open) - 11 * openV) * h; open += openV * h;
        swingV += (-46 * swing - 2.6 * swingV - 0.11 * push) * h; swing += swingV * h;
      }
      var settled = function (at, to, v) { return Math.abs(at - to) < 0.002 && Math.abs(v) < 0.01; };
      if (settled(wind, toWind, windV) && settled(lift, toLift, liftV) && settled(open, toOpen, openV) && settled(swing, 0, swingV)) {
        wind = toWind; lift = toLift; open = toOpen; swing = 0; windV = liftV = openV = swingV = 0; last = null; bn.draw(wind, lift, open, 0); return;
      }
      bn.draw(wind, lift, open, swing * 57.3);
      frame = requestAnimationFrame(step);
    }
    function ask(e) {
      var b = holder.getBoundingClientRect();
      var over = e && b.width && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
      toWind = over ? (e.clientX - b.left) / b.width * 2 - 1 : 0;
      toLift = over ? (e.clientY - b.top) / b.height * 2 - 1 : 0;
      toOpen = e ? 1 : 0;
      if (bn.root.classList.contains("on") !== !!e) bn.root.classList.toggle("on", !!e);
      if (frame === null) frame = requestAnimationFrame(step);
    }
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) {
      var seen = false, ticking = false, before = null, gone = 0;
      var drift = function (now) {
        if (!seen) { ticking = false; before = null; return; }
        if (before !== null) gone += Math.min(now - before, 100);
        before = now;
        var t = gone / 1000;
        bn.draw(0.6 * Math.sin(t / 26 * 2 * Math.PI), 0, 0.5 - 0.5 * Math.cos(t / 9 * 2 * Math.PI), 2.5 * Math.sin(t / 3.1 * 2 * Math.PI));
        requestAnimationFrame(drift);
      };
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; bn.root.classList.toggle("on", seen); if (seen && !ticking) { ticking = true; requestAnimationFrame(drift); } }).observe(holder);
    } else {
      card.addEventListener("pointermove", ask);
      card.addEventListener("pointerleave", function () { ask(null); });
    }
  }

  // Every image in the page whose file name is a spec's id is drawn live in
  // its place, and so is one that comes into the page later: a paged
  // listing (Quarto's, with `page-size`) puts the next page's cards in only
  // when it is turned to.
  var watching = false;
  function liveAll(specs) {
    specs = specs || window.HAIRLINE_SPECS || {};
    var one = function (img) {
      var m = (img.getAttribute("src") || "").match(/([^/?#]+)\.png(?:[?#].*)?$/);
      if (m && specs[m[1]]) live(img, specs[m[1]]);
    };
    var scan = function (root) { [].forEach.call(root.querySelectorAll("img[src]"), one); };
    scan(document);
    if (watching) return;
    watching = true;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        [].forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.tagName === "IMG") one(n); else scan(n);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.Hairline = { render: render, live: live, liveAll: liveAll };

  // Once the two faces the words use are in (a title's size is measured).
  // Not `document.fonts.ready`, which waits for every face the page loads,
  // a large Chinese web face among them, and left banners undrawn.
  if (window.HAIRLINE_SPECS) {
    var go = function () { liveAll(); };
    Promise.all([document.fonts.load("96px Optima"), document.fonts.load("26px 'Maple Mono'")]).then(go, go);
  }
})();
