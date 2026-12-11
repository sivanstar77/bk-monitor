/*
 * Tencent is pleased to support the open source community by making
 * 蓝鲸智云PaaS平台 (BlueKing PaaS) available.
 *
 * Copyright (C) 2017-2025 Tencent.  All rights reserved.
 *
 * 蓝鲸智云PaaS平台 (BlueKing PaaS) is licensed under the MIT License.
 *
 * License for 蓝鲸智云PaaS平台 (BlueKing PaaS):
 *
 * ---------------------------------------------------
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
 * to permit persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of
 * the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
 * THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
 * CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
 * IN THE SOFTWARE.
 */
import { Component, Emit, Prop, Watch } from 'vue-property-decorator';
import { Component as tsc } from 'vue-tsx-support';

import AlarmGroup from '../../strategy-config/strategy-config-set-new/components/alarm-group';
import VerifyItem from '../../strategy-config/strategy-config-set-new/components/verify-item';
import { type IDispatchConfigFormValue } from '../typing';

import './dispatch-config-edit.scss';

interface IProps {
  alarmGroupList?: any[];
  alarmGroupListLoading?: boolean;
  bizId?: number | string;
  value: IDispatchConfigFormValue;
  close: () => void;
  refreshAlarm?: () => void;
  showAlarmGroupDetail?: (id: number) => void;
}

interface IEvent {
  onSubmit?: IDispatchConfigFormValue;
}

const defaultFormValue = (): IDispatchConfigFormValue => ({
  aiAnalysisEnabled: false,
  aiAnalysisExplicit: false,
  aiAnalysisUserGroups: [],
  noiseEnabled: false,
  noiseRemark: '',
});

@Component({
  name: 'DispatchConfigEdit',
})
export default class DispatchConfigEdit extends tsc<IProps, IEvent> {
  @Prop({ default: () => defaultFormValue(), type: Object }) value: IDispatchConfigFormValue;
  @Prop({ default: () => [], type: Array }) alarmGroupList: any[];
  @Prop({ default: false, type: Boolean }) alarmGroupListLoading: boolean;
  @Prop({ default: () => {}, type: Function }) close: () => void;
  @Prop({ default: () => {}, type: Function }) showAlarmGroupDetail: (id: number) => void;
  @Prop({ default: () => {}, type: Function }) refreshAlarm: () => void;
  @Prop({ default: 0, type: [Number, String] }) bizId: number | string;

  form: IDispatchConfigFormValue = defaultFormValue();
  aiGroupMode: 'default' | 'explicit' = 'default';
  errorMsg = '';

  @Watch('value', { immediate: true, deep: true })
  handleValueChange() {
    this.form = {
      ...defaultFormValue(),
      ...this.value,
      aiAnalysisUserGroups: [...(this.value?.aiAnalysisUserGroups || [])],
      noiseRemark: this.value?.noiseRemark || '',
    };
    this.aiGroupMode = this.form.aiAnalysisExplicit ? 'explicit' : 'default';
  }

  @Emit('submit')
  emitSubmit(value: IDispatchConfigFormValue) {
    return value;
  }

  handleAiEnabledChange(enabled: boolean) {
    if (this.form.noiseEnabled) {
      return;
    }
    this.form.aiAnalysisEnabled = enabled;
    if (!enabled) {
      this.form.aiAnalysisExplicit = false;
      this.form.aiAnalysisUserGroups = [];
      this.aiGroupMode = 'default';
    }
  }

  handleNoiseEnabledChange(enabled: boolean) {
    this.form.noiseEnabled = enabled;
    if (enabled) {
      this.form.aiAnalysisEnabled = false;
      this.form.aiAnalysisExplicit = false;
      this.form.aiAnalysisUserGroups = [];
      this.aiGroupMode = 'default';
    } else {
      this.form.noiseRemark = '';
    }
  }

  handleAiGroupModeChange(mode: 'default' | 'explicit') {
    this.aiGroupMode = mode;
    this.form.aiAnalysisExplicit = mode === 'explicit';
    if (mode === 'default') {
      this.form.aiAnalysisUserGroups = [];
      this.errorMsg = '';
    }
  }

  handleOpenAiConfig() {
    const bizId = this.bizId || this.$store?.getters?.bizId;
    if (!bizId) return;
    const url = `${location.origin}${location.pathname}?bizId=${bizId}#/ai-config`;
    window.open(url, '_blank');
  }

  handleSubmit() {
    if (this.form.aiAnalysisEnabled && this.form.aiAnalysisExplicit && !this.form.aiAnalysisUserGroups.length) {
      this.errorMsg = window.i18n.tc('选择告警组');
      return;
    }
    this.errorMsg = '';
    this.emitSubmit({
      ...this.form,
      noiseRemark: (this.form.noiseRemark || '').trim(),
      aiAnalysisUserGroups: this.form.aiAnalysisExplicit ? [...this.form.aiAnalysisUserGroups] : [],
      aiAnalysisExplicit: this.form.aiAnalysisEnabled && this.form.aiAnalysisExplicit,
    });
    this.close();
  }

  render() {
    const noiseOn = this.form.noiseEnabled;
    return (
      <div class='dispatch-config-edit-container'>
        <div class='dispatch-config-edit-header'>{this.$t('处理扩展')}</div>
        <div class='dispatch-config-edit-content'>
          <div class='section-block'>
            <bk-checkbox
              v-model={this.form.aiAnalysisEnabled}
              disabled={noiseOn}
              onChange={this.handleAiEnabledChange}
            >
              {this.$t('AI 分析')}
            </bk-checkbox>
            {this.form.aiAnalysisEnabled && !noiseOn && (
              <div class='section-body'>
                <bk-radio-group
                  class='ai-mode-group'
                  vModel={this.aiGroupMode}
                  onChange={this.handleAiGroupModeChange}
                >
                  <bk-radio value='default'>{this.$t('按告警分派通知逻辑处理')}</bk-radio>
                  <bk-radio value='explicit'>{this.$t('指定 AI 分析结果通知告警组')}</bk-radio>
                </bk-radio-group>
                {this.aiGroupMode === 'explicit' && (
                  <VerifyItem errorMsg={this.errorMsg}>
                    <AlarmGroup
                      v-model={this.form.aiAnalysisUserGroups}
                      isOpenNewPage={true}
                      isRefresh={true}
                      list={this.alarmGroupList}
                      loading={this.alarmGroupListLoading}
                      tagClick={this.showAlarmGroupDetail}
                      onChange={() => {
                        this.errorMsg = '';
                      }}
                      onRefresh={this.refreshAlarm}
                    />
                  </VerifyItem>
                )}
                <div class='ai-config-link'>
                  <bk-button
                    text={true}
                    onClick={this.handleOpenAiConfig}
                  >
                    {this.$t('前往 AI 配置')}
                  </bk-button>
                </div>
              </div>
            )}
          </div>
          <div class='section-block'>
            <bk-checkbox
              v-model={this.form.noiseEnabled}
              onChange={this.handleNoiseEnabledChange}
            >
              {this.$t('噪声')}
            </bk-checkbox>
            {noiseOn && (
              <div class='section-body'>
                <div class='noise-tip'>{this.$t('开启噪声后将关闭通知、流程与 AI 分析')}</div>
                <bk-input
                  v-model={this.form.noiseRemark}
                  maxlength={200}
                  placeholder={this.$t('备注（选填）')}
                />
              </div>
            )}
          </div>
        </div>
        <div class='dispatch-config-edit-footer'>
          <bk-button
            class='mr8'
            size='small'
            theme='primary'
            onClick={this.handleSubmit}
          >
            {this.$t('确定')}
          </bk-button>
          <bk-button
            size='small'
            onClick={this.close}
          >
            {this.$t('取消')}
          </bk-button>
        </div>
      </div>
    );
  }
}