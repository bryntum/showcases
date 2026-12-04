// The people's photos (resources/images/users), by file name. Vite gives each its built URL
const urls = import.meta.glob('../../resources/images/users/*.jpg', { eager : true, query : '?url', import : 'default' });

/**
 * What Bryntum's AvatarRendering draws a person from: the photo, with the initials and colour to fall back on
 * @param {Object} person `{ id, name, color, image }` of data/network.json
 * @returns {Object} The options of AvatarRendering#getResourceAvatar
 */
export const face = person => ({
    imageUrl : person?.image && urls[`../../resources/images/users/${person.image}`],
    initials : person?.id,
    color    : person?.color,
    alt      : person?.name
});
