#!/usr/bin/env ruby
# frozen_string_literal: true

# Reproducibly apply the Bookdrift Xcode steps from iphone-native/XCODE_STEPS.md.
# Safe to run on Linux (project generation) and on macOS CI after `npx cap sync ios`.

require 'fileutils'
require 'pathname'
require 'xcodeproj'

ROOT = Pathname.new(__dir__).join('..').expand_path
IOS_DIR = ROOT.join('ios')
PROJECT_PATH = IOS_DIR.join('App/App.xcodeproj')
APP_GROUP_NAME = 'App'
WIDGET_NAME = 'BookdriftWidget'
APP_BUNDLE_ID = 'app.bookdrift'
WIDGET_BUNDLE_ID = 'app.bookdrift.BookdriftWidget'
DEPLOYMENT_TARGET = '17.0'
SCHEME_NAME = 'App'

APP_SOURCES = %w[
  FocusSessionPlugin.swift
  FocusActivityAttributes.swift
  WidgetBridgePlugin.swift
  BookdriftIntents.swift
  ShortcutBridgePlugin.swift
].freeze

WIDGET_SOURCES = %w[
  BookdriftWidget.swift
  BookdriftWidgetBundle.swift
  FocusLiveActivity.swift
  FocusActivityAttributes.swift
].freeze

def abort_with(message)
  warn "configure-ios: #{message}"
  exit 1
end

abort_with("missing #{PROJECT_PATH}. Run `npx cap add ios` first.") unless PROJECT_PATH.exist?

project = Xcodeproj::Project.open(PROJECT_PATH.to_s)
app_target = project.targets.find { |target| target.name == APP_GROUP_NAME }
abort_with('App target missing from the Capacitor project') unless app_target

app_group = project.main_group[APP_GROUP_NAME] || project.main_group.find_subpath(APP_GROUP_NAME, true)
widget_group = project.main_group[WIDGET_NAME] || project.main_group.new_group(WIDGET_NAME, WIDGET_NAME)

def file_ref_named(group, filename)
  group.files.find { |file| file.path == filename || file.name == filename }
end

def ensure_source(target, group, filename)
  ref = file_ref_named(group, filename) || group.new_file(filename)
  already = target.source_build_phase.files_references.include?(ref)
  target.source_build_phase.add_file_reference(ref, true) unless already
  ref
end

def ensure_resource(target, group, filename)
  ref = file_ref_named(group, filename) || group.new_file(filename)
  already = target.resources_build_phase.files_references.include?(ref)
  target.resources_build_phase.add_file_reference(ref, true) unless already
  ref
end

def ensure_group_file(group, filename)
  file_ref_named(group, filename) || group.new_file(filename)
end

APP_SOURCES.each do |filename|
  path = IOS_DIR.join('App/App', filename)
  abort_with("missing #{path}. Run `node scripts/wire-native.mjs` first.") unless path.exist?
  ensure_source(app_target, app_group, filename)
end

ensure_group_file(app_group, 'App.entitlements')
ensure_group_file(app_group, 'Info.plist')

widget_target = project.targets.find { |target| target.name == WIDGET_NAME }
widget_target ||= project.new_target(:app_extension, WIDGET_NAME, :ios, DEPLOYMENT_TARGET)

WIDGET_SOURCES.each do |filename|
  path = IOS_DIR.join('App/BookdriftWidget', filename)
  abort_with("missing #{path}. Run `node scripts/wire-native.mjs` first.") unless path.exist?
  ensure_source(widget_target, widget_group, filename)
end

ensure_group_file(widget_group, 'Info.plist')
ensure_group_file(widget_group, 'BookdriftWidget.entitlements')

# FocusActivityBundle.swift must not be compiled; BookdriftWidgetBundle is the @main entry.
%w[FocusActivityBundle.swift].each do |banned|
  widget_group.files.select { |file| file.path == banned }.each do |ref|
    widget_target.source_build_phase.files.select { |build_file| build_file.file_ref == ref }.each(&:remove_from_project)
    ref.remove_from_project
  end
end

def linked_framework_names(target)
  target.frameworks_build_phase.files.filter_map do |build_file|
    ref = build_file.file_ref
    next unless ref
    File.basename((ref.name || ref.path).to_s)
  end
end

def ensure_system_frameworks(target, names)
  existing = linked_framework_names(target)
  names.each do |framework|
    basename = framework.end_with?('.framework') ? framework : "#{framework}.framework"
    next if existing.include?(basename)
    short_name = basename.sub(/\.framework\z/, '')
    begin
      target.add_system_framework(short_name)
    rescue StandardError
      target.add_system_frameworks([short_name]) if target.respond_to?(:add_system_frameworks)
    end
    existing << basename
  end
end

def dedupe_frameworks(target)
  seen = {}
  target.frameworks_build_phase.files.dup.each do |build_file|
    ref = build_file.file_ref
    next unless ref
    name = File.basename((ref.name || ref.path).to_s)
    next if name.empty?
    if seen[name]
      build_file.remove_from_project
    else
      seen[name] = true
    end
  end
end

ensure_system_frameworks(widget_target, %w[WidgetKit SwiftUI ActivityKit])
ensure_system_frameworks(app_target, %w[ActivityKit WidgetKit AppIntents])
dedupe_frameworks(widget_target)
dedupe_frameworks(app_target)

# xcodeproj on Linux writes absolute SDK paths such as iPhoneOS26.0.sdk.
# Point every system framework at SDKROOT so CI can use whichever Xcode is selected.
project.files.each do |file|
  name = File.basename((file.name || file.path).to_s)
  next unless name.end_with?('.framework')
  file.name = name
  file.path = "System/Library/Frameworks/#{name}"
  file.source_tree = 'SDKROOT'
end

embed_phase = app_target.copy_files_build_phases.find { |phase| phase.name == 'Embed Foundation Extensions' }
unless embed_phase
  embed_phase = app_target.new_copy_files_build_phase('Embed Foundation Extensions')
  embed_phase.symbol_dst_subfolder_spec = :plug_ins
end
unless embed_phase.files_references.include?(widget_target.product_reference)
  build_file = embed_phase.add_file_reference(widget_target.product_reference, true)
  build_file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
end

unless app_target.dependencies.any? { |dependency| dependency.target == widget_target }
  app_target.add_dependency(widget_target)
end

project.build_configurations.each do |config|
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = DEPLOYMENT_TARGET
end

team_id = ENV['APPLE_TEAM_ID'].to_s.strip

app_target.build_configurations.each do |config|
  settings = config.build_settings
  settings['PRODUCT_BUNDLE_IDENTIFIER'] = APP_BUNDLE_ID
  settings['PRODUCT_NAME'] = '$(TARGET_NAME)'
  settings['INFOPLIST_FILE'] = 'App/Info.plist'
  settings['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements'
  settings['IPHONEOS_DEPLOYMENT_TARGET'] = DEPLOYMENT_TARGET
  settings['SWIFT_VERSION'] = '5.0'
  settings['TARGETED_DEVICE_FAMILY'] = '1,2'
  settings['CODE_SIGN_STYLE'] = 'Automatic'
  settings['DEVELOPMENT_TEAM'] = team_id unless team_id.empty?
  settings['MARKETING_VERSION'] ||= '1.0'
  settings['CURRENT_PROJECT_VERSION'] ||= '1'
end

widget_target.build_configurations.each do |config|
  settings = config.build_settings
  settings['PRODUCT_BUNDLE_IDENTIFIER'] = WIDGET_BUNDLE_ID
  settings['PRODUCT_NAME'] = '$(TARGET_NAME)'
  settings['INFOPLIST_FILE'] = 'BookdriftWidget/Info.plist'
  settings['CODE_SIGN_ENTITLEMENTS'] = 'BookdriftWidget/BookdriftWidget.entitlements'
  settings['IPHONEOS_DEPLOYMENT_TARGET'] = DEPLOYMENT_TARGET
  settings['SWIFT_VERSION'] = '5.0'
  settings['TARGETED_DEVICE_FAMILY'] = '1,2'
  settings['CODE_SIGN_STYLE'] = 'Automatic'
  settings['DEVELOPMENT_TEAM'] = team_id unless team_id.empty?
  settings['SKIP_INSTALL'] = 'YES'
  settings['APPLICATION_EXTENSION_API_ONLY'] = 'YES'
  settings['GENERATE_INFOPLIST_FILE'] = 'NO'
  settings['LD_RUNPATH_SEARCH_PATHS'] = [
    '$(inherited)',
    '@executable_path/Frameworks',
    '@executable_path/../../Frameworks'
  ]
  settings['MARKETING_VERSION'] = app_target.build_configurations.first.build_settings['MARKETING_VERSION'] || '1.0'
  settings['CURRENT_PROJECT_VERSION'] = app_target.build_configurations.first.build_settings['CURRENT_PROJECT_VERSION'] || '1'
  settings['CLANG_ENABLE_MODULES'] = 'YES'
end

project.root_object.attributes['TargetAttributes'] ||= {}
project.root_object.attributes['TargetAttributes'][app_target.uuid] ||= {}
project.root_object.attributes['TargetAttributes'][widget_target.uuid] ||= {}
[app_target, widget_target].each do |target|
  attrs = project.root_object.attributes['TargetAttributes'][target.uuid]
  attrs['ProvisioningStyle'] = 'Automatic'
  attrs['SystemCapabilities'] ||= {}
  attrs['SystemCapabilities']['com.apple.ApplicationGroups.iOS'] = { 'enabled' => '1' }
end
project.root_object.attributes['TargetAttributes'][app_target.uuid]['SystemCapabilities']['com.apple.InAppPurchase'] = { 'enabled' => '1' }

project.save

scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(app_target, nil, launch_target: true)
scheme.add_build_target(widget_target)
scheme.save_as(PROJECT_PATH.to_s, SCHEME_NAME, true)

puts "configure-ios: App + #{WIDGET_NAME} targets ready (#{APP_BUNDLE_ID}, group.app.bookdrift, iOS #{DEPLOYMENT_TARGET})"
