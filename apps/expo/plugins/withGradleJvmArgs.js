/**
 * Gradle daemon memory for the release build. Expo's template caps
 * metaspace at 512 MB; the 2.0.3 release build (Expo 58.1 / RN 0.88.2, the
 * Nitro and VisionCamera native modules) died with
 * `java.lang.OutOfMemoryError: Metaspace` after 34 minutes on that cap.
 */
const { withGradleProperties } = require('@expo/config-plugins');

const JVM_ARGS = '-Xmx4096m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8';

function withGradleJvmArgs(config) {
  return withGradleProperties(config, (mod) => {
    mod.modResults = mod.modResults.filter((item) => !(item.type === 'property' && item.key === 'org.gradle.jvmargs'));
    mod.modResults.push({ type: 'property', key: 'org.gradle.jvmargs', value: JVM_ARGS });
    return mod;
  });
}

module.exports = withGradleJvmArgs;
