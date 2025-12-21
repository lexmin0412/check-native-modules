# check-native-modules

一个用于检查项目中是否存在原生依赖（Native Modules）的 CLI 工具。

## 简介

此工具可以扫描项目的 `node_modules` 和 `package.json`，识别出所有直接或间接依赖的原生模块（C/C++ Addons）。这对于跨平台部署（如 Alpine Linux, Serverless 环境）或排查构建问题非常有帮助。

## 使用方法

无需安装，直接通过 `npx` 使用：

```bash
npx check-native-modules
```

或者全局安装：

```bash
npm install -g check-native-modules
check-native-modules
```

## 功能

- 自动扫描当前目录下的依赖树。
- 识别原生模块（通过 `binding.gyp`、`gypfile`、`prebuild-install` 等特征）。
- 区分 **直接依赖** 和 **间接依赖**。
- 对于间接依赖，显示其引入路径（即哪个包依赖了它）。

## 示例输出

```
Found 2 native modules:

[Direct] canvas@2.11.2

[Indirect] fsevents@2.3.3
   Requested by: chokidar
```

## 原理

使用 `@npmcli/arborist` 解析实际安装的依赖树 (`loadActual`)，并检查每个包的元数据及文件结构特征来判断是否为原生模块。如果 `node_modules` 不存在，会尝试读取 `package-lock.json` (`loadVirtual`) 进行静态分析（准确度可能较低）。
