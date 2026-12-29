// Editable site content.
// photos: { src, alt, caption, source, place, year }; leave out what is not known
window.MD_CONTENT = {
  email: '',
  photos: [
    { src: 'assets/gallery/01.webp', caption: 'At the mic',
      alt: 'Mereece holding a microphone at an event, in a black and white floral dress' },
    { src: 'assets/gallery/02.webp', caption: 'In the studio',
      alt: 'Mereece speaking into a studio microphone at a radio desk' },
    { src: 'assets/gallery/03.webp', caption: 'Interview',
      alt: 'Mereece interviewing a performer with a handheld microphone' },
    { src: 'assets/gallery/04.webp', caption: 'Studio session',
      alt: 'Mereece at a studio desk with a microphone' },
    { src: 'assets/gallery/05.webp', caption: 'Speaking',
      alt: 'Mereece speaking to a room in front of framed artworks' },
    { src: 'assets/gallery/06.webp', caption: 'Event',
      alt: 'Mereece with a woman holding a framed certificate' },
    { src: 'assets/gallery/07.webp', caption: 'Media wall',
      alt: 'Mereece posing at a media wall' },
    { src: 'assets/gallery/08.webp', caption: 'Portrait',
      alt: 'Portrait of Mereece laughing, in an orange top' },
    { src: 'assets/gallery/09.webp', caption: 'Profile',
      alt: 'Mereece in profile, in a rust orange dress' },
    { src: 'assets/gallery/10.webp', caption: 'Through the leaves',
      alt: 'Mereece smiling through green leaves' },
    { src: 'assets/gallery/11.webp', caption: 'Stillness',
      alt: 'Portrait of Mereece with her eyes closed' },
    { src: 'assets/gallery/12.webp', caption: 'Pink arch',
      alt: 'Mereece in a pink dress under a pink arch at an outdoor event' },
  ].map(function (photo) {
    photo.source = 'Instagram, @me_reecedry';
    return photo;
  })
};
