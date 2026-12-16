import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { projects, projectHash, projectFromHash } from '../src/projectCatalog.js';
import { videoWorks } from '../src/portfolioMedia.js';

test('every case has a unique shareable fragment and the index opens without a dialog', () => {
  assert.equal(projectFromHash('#works'), undefined);
  assert.equal(projectFromHash('#works/missing'), undefined);
  for (const project of projects) {
    assert.match(projectHash(project), /^#works\/[a-z0-9-]+$/);
    assert.equal(projectFromHash(projectHash(project)), project);
  }
});

test('case covers, original media and prepared video sources are available', async () => {
  async function checkFile(path) {
    const file = await stat(new URL('../public/assets/' + path, import.meta.url));
    assert.ok(file.isFile() && file.size > 0, path);
  }
  for (const project of projects) {
    await checkFile(project.cover);
    assert.ok(project.media.length, project.title);
    for (const item of project.media) {
      assert.ok(item.caption);
      if (item.video) {
        assert.ok(videoWorks.some(({ file }) => file === item.video), item.video);
        await checkFile('videos/' + item.video);
      } else {
        assert.ok(item.width > 0 && item.height > 0, item.image);
        await checkFile(item.image);
      }
    }
  }
});
