import { MAX_PHOTO_BYTES, photoFileName, photoProblem, uploadError } from './photo';

describe('photoProblem', () => {
  it('accepts JPEG, PNG and WebP up to 5 MB', () => {
    expect(photoProblem({ mimeType: 'image/jpeg', fileSize: MAX_PHOTO_BYTES })).toBeNull();
    expect(photoProblem({ mimeType: 'image/PNG', fileSize: 1000 })).toBeNull();
    expect(photoProblem({ mimeType: 'image/webp' })).toBeNull();
  });

  it('refuses another format', () => {
    expect(photoProblem({ mimeType: 'image/gif', fileSize: 1000 })).toBe(
      'Choisis une photo JPEG, PNG ou WebP.',
    );
  });

  it('refuses a photo over 5 MB', () => {
    expect(photoProblem({ mimeType: 'image/jpeg', fileSize: MAX_PHOTO_BYTES + 1 })).toBe(
      'Cette photo est trop lourde : 5 Mo maximum.',
    );
  });

  it('lets an unknown type or size through, the API checks it', () => {
    expect(photoProblem({})).toBeNull();
    expect(photoProblem({ mimeType: null, fileSize: null })).toBeNull();
  });
});

describe('uploadError', () => {
  it('explains a 413', () => {
    expect(uploadError(413)).toBe('Cette photo est trop lourde : 5 Mo maximum.');
  });

  it('shows the API detail of a 400', () => {
    expect(uploadError(400, 'Not an image')).toBe('Not an image');
  });

  it('falls back to a generic message', () => {
    expect(uploadError(400)).toBe('Ta photo n’a pas pu être envoyée. Réessaie.');
    expect(uploadError(500, 'boom')).toBe('Ta photo n’a pas pu être envoyée. Réessaie.');
  });
});

describe('photoFileName', () => {
  it('follows the type, JPEG by default', () => {
    expect(photoFileName('image/png')).toBe('photo.png');
    expect(photoFileName('image/webp')).toBe('photo.webp');
    expect(photoFileName('image/jpeg')).toBe('photo.jpg');
    expect(photoFileName(undefined)).toBe('photo.jpg');
  });
});
