# Sunoport

A responsive, browser-based music player. Open index.html and app.js together via a static server or import the repository into Vercel with no build step.

## Listening

Play audio mix starts an audio-only queue of available Audius songs and local files. Tap the mini-player for artwork, seeking, shuffle and repeat. Background playback and hardware controls depend on browser and device support. The audio queue never switches to a video automatically.

Search shows curated artist and label videos in a visible YouTube player. Other searches can use MusicBrainz recordings, ListenBrainz audience counts and artist picks, links to YouTube Music, and separately identified community audio. Catalogue matches are not proof of a playable recording. YouTube playback may contain ads and requires the visible player.

## Your library

Use the heart to like a song and the plus button to make a playlist. The personal mix uses shared artists, genres and tags, early skips, likes and completed plays. Library, playlists and listening data are browser-local. Reselect local files after a refresh. Clearing site data resets the profile.

## Privacy

The site is public. There is no login or sharing backend. Searches and media requests reach the respective providers, including YouTube thumbnail images. Selected device audio is played locally. No API secrets or audio files are stored in this repository.
