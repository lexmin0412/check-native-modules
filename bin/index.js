#!/usr/bin/env node

import Arborist from '@npmcli/arborist';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';

function isNativeModule(node) {
  // 1. Check package.json metadata
  if (node.package) {
    if (node.package.gypfile) return true;
    
    // Check scripts
    const scripts = node.package.scripts || {};
    const installScript = scripts.install || scripts.postinstall || scripts.preinstall || '';
    if (installScript.includes('node-gyp') || 
        installScript.includes('prebuild-install') || 
        installScript.includes('node-pre-gyp')) {
      return true;
    }
    
    // Check binary field (some native modules use this)
    if (node.package.binary) return true;
  }

  // 2. Check file system for binding.gyp (only if installed)
  try {
      if (fs.existsSync(node.path)) {
        if (fs.existsSync(path.join(node.path, 'binding.gyp'))) {
            return true;
        }
        // Check for .node files in build/Release?
        // Might be too aggressive, but let's check standard location
        // const releasePath = path.join(node.path, 'build', 'Release');
        // if (fs.existsSync(releasePath)) {
        //    // Check if any .node file exists
        // }
      }
  } catch (e) {
      // Ignore fs errors
  }
  
  return false;
}

async function main() {
  const targetDir = process.cwd();
  
  try {
    const arb = new Arborist({ path: targetDir });
    let tree;
    let mode = 'actual';

    try {
        tree = await arb.loadActual();
    } catch (e) {
        try {
            tree = await arb.loadVirtual();
            mode = 'virtual';
            console.log(chalk.yellow('⚠️  node_modules not found, scanning lockfile...'));
        } catch (e2) {
            console.error(chalk.red('Could not load dependency tree. Ensure package.json and lockfile/node_modules exist.'));
            process.exit(1);
        }
    }

    const nativeModules = [];

    for (const node of tree.inventory.values()) {
      if (node.isRoot) continue;
      
      if (isNativeModule(node)) {
        nativeModules.push(node);
      }
    }

    if (nativeModules.length === 0) {
      console.log(chalk.green('✅ No native modules found.'));
      return;
    }

    console.log(chalk.bold(`Found ${nativeModules.length} native modules:`));
    console.log('');
    
    for (const node of nativeModules) {
      const isDirect = [...node.edgesIn].some(edge => edge.from.isRoot);
      const typeStr = isDirect ? chalk.green('[Direct]') : chalk.yellow('[Indirect]');
      
      console.log(`${typeStr} ${chalk.bold(node.name)}@${node.version}`);
      
      if (!isDirect) {
        // Logic to show path
        const importedBy = [...node.edgesIn]
          .filter(edge => !edge.from.isRoot)
          .map(edge => edge.from.name);
        
        // Remove duplicates
        const uniqueImportedBy = [...new Set(importedBy)];

        if (uniqueImportedBy.length > 0) {
           console.log(`   Requested by: ${chalk.cyan(uniqueImportedBy.join(', '))}`);
        }
      }
      console.log('');
    }

  } catch (error) {
    console.error(chalk.red('Error:'), error);
    process.exit(1);
  }
}

main();
