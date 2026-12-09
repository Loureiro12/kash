// @ts-check
const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

/**
 * Ciclo de vida por cena (UIScene) no iOS. O SDK do iOS 27 (Xcode 27+) derruba o app na abertura
 * (`UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`) se ele não adotar cenas, e o
 * template do prebuild do Expo 57 ainda cria a janela no AppDelegate.
 *
 * - Info.plist: `UIApplicationSceneManifest` com a cena padrão do Expo (`EXExpoAppSceneDelegate`).
 * - AppDelegate: conforma a `ExpoReactNativeFactoryProvider` e deixa de criar a janela e iniciar o
 *   React Native; quem faz isso é a cena (que também repassa links, atividades e atalhos).
 * @type {import('expo/config-plugins').ConfigPlugin}
 */
const withSceneLifecycle = (config) => {
  config = withInfoPlist(config, (cfg) => {
    cfg.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          { UISceneConfigurationName: 'Default', UISceneDelegateClassName: 'EXExpoAppSceneDelegate' },
        ],
      },
    };
    return cfg;
  });

  return withAppDelegate(config, (cfg) => {
    if (cfg.modResults.language !== 'swift') throw new Error('withSceneLifecycle: AppDelegate em Swift esperado.');
    let src = cfg.modResults.contents;
    if (src.includes('ExpoReactNativeFactoryProvider')) return cfg;

    const steps = /** @type {const} */ ([
      [/class AppDelegate: ExpoAppDelegate \{/, 'class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {'],
      [/\n\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)/, ''],
      [
        /\n\s*factory\.startReactNative\(\s*withModuleName:\s*"main",\s*in:\s*window,\s*launchOptions:\s*launchOptions\)/,
        '\n    // a janela e o React Native são criados pela cena (EXExpoAppSceneDelegate)',
      ],
    ]);
    for (const [pattern, replacement] of steps) {
      if (!pattern.test(src)) throw new Error(`withSceneLifecycle: trecho não encontrado no AppDelegate: ${pattern}`);
      src = src.replace(pattern, replacement);
    }
    cfg.modResults.contents = src;
    return cfg;
  });
};

module.exports = withSceneLifecycle;
