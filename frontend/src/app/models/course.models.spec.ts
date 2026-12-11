import { COURSE_TAG_CLASSES, COURSE_TAGS } from './course.models';

describe('Course tags', () => {
  it.each(COURSE_TAGS)('gives the tag %s its own badge colors', (tag) => {
    expect(COURSE_TAG_CLASSES[tag]).toMatch(/^bg-\S+ text-\S+$/);
  });

  it('gives each tag a different background', () => {
    const backgrounds = COURSE_TAGS.map((tag) => COURSE_TAG_CLASSES[tag].split(' ')[0]);

    expect(new Set(backgrounds).size).toBe(COURSE_TAGS.length);
  });
});
